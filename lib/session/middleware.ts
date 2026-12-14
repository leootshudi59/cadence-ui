import type { Middleware } from "openapi-fetch";
import { logout, refreshSession } from "./client";
import { getAccessToken } from "./store";

// The openapi-fetch middleware of the authenticated API client
// (lib/api/http/client.ts):
//   onRequest  adds `Authorization: Bearer <access token>` when a session exists;
//   onResponse on a 401, refreshes ONCE (shared with every other caller, see
//              refreshSession) and replays the request ONCE with the new token.
//              If the replay is still a 401, the session is ended and the
//              provider sends the user to /login.

/** The token each outgoing request carried, to tell "stale" from "revoked". */
const sentToken = new WeakMap<Request, string>();

/**
 * A copy of each request made BEFORE it is sent: once fetch() has run, the
 * original's body is consumed and could not be replayed.
 */
const replayCopy = new WeakMap<Request, Request>();

export const sessionMiddleware: Middleware = {
  onRequest({ request }) {
    const token = getAccessToken();
    if (token === null) return undefined;
    request.headers.set("authorization", `Bearer ${token}`);
    sentToken.set(request, token);
    replayCopy.set(request, request.clone());
    return request;
  },

  async onResponse({ request, response }) {
    if (response.status !== 401) return undefined;

    const sent = sentToken.get(request);
    const copy = replayCopy.get(request);
    // No bearer was sent (a public call) or nothing to replay: a 401 here is
    // the caller's to handle, there is no session to refresh.
    if (sent === undefined || copy === undefined) return undefined;
    sentToken.delete(request);
    replayCopy.delete(request);

    // Another request may have refreshed while this one was in flight: then
    // the token it carried is merely stale, and the new one is already here.
    let token = getAccessToken();
    if (token === null || token === sent) {
      const result = await refreshSession();
      if (!result.ok) {
        // `session_ended` already cleared the session (-> /login). A
        // transient failure (503, offline) leaves the session in place, and
        // the caller sees the original 401 and may retry later.
        return undefined;
      }
      token = result.session.accessToken;
    }

    copy.headers.set("authorization", `Bearer ${token}`);
    const replay = await fetch(copy);
    if (replay.status === 401) {
      // A fresh token was refused too: the account is no longer valid here.
      await logout();
    }
    return replay;
  },
};
