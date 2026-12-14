import { ApiError } from "@/lib/api/http/errors";
import { SESSION_API_PATH } from "./config";
import {
  sessionResponseSchema,
  type LoginBody,
  type ResendBody,
  type Session,
  type SignupBody,
  type VerifyBody,
} from "./schemas";
import {
  clearSession,
  getAccessToken,
  getSessionSnapshot,
  setSession,
} from "./store";

// Browser -> route handlers (app/api/session/*). The browser never calls
// cadence-api's /auth routes itself and never sees the refresh token: the
// handlers keep it in an httpOnly cookie and answer with the access token
// only. Every call is a same-origin POST that carries the cookie by itself.

async function post(
  action: string,
  init: { body?: unknown; bearer?: string | null } = {},
): Promise<Response> {
  const headers: Record<string, string> = {};
  if (init.body !== undefined) headers["content-type"] = "application/json";
  if (init.bearer) headers.authorization = `Bearer ${init.bearer}`;

  let response: Response;
  try {
    response = await fetch(`${SESSION_API_PATH}/${action}`, {
      method: "POST",
      headers,
      body: init.body === undefined ? null : JSON.stringify(init.body),
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (error) {
    throw ApiError.network(error);
  }

  if (!response.ok) {
    const raw: unknown = await response.json().catch(() => undefined);
    throw ApiError.fromResponse(response.status, raw);
  }
  return response;
}

async function readSession(response: Response): Promise<Session> {
  const raw: unknown = await response.json().catch(() => undefined);
  const parsed = sessionResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw ApiError.unexpected(new Error("Unreadable session answer"));
  }
  return parsed.data;
}

export async function login(body: LoginBody): Promise<void> {
  setSession(await readSession(await post("login", { body })));
}

/** Always answers 202 server-side, whether or not the address was free. */
export async function signup(body: SignupBody): Promise<void> {
  await post("signup", { body });
}

/** Always answers 202 server-side, whether or not the address exists. */
export async function resend(body: ResendBody): Promise<void> {
  await post("resend", { body });
}

export async function verify(body: VerifyBody): Promise<void> {
  setSession(await readSession(await post("verify", { body })));
}

/**
 * Ends the session: the handler revokes it upstream and ALWAYS clears the
 * cookies; the in-memory session is dropped whatever the network said.
 */
export async function logout(): Promise<void> {
  try {
    await post("logout", { bearer: getAccessToken() });
  } catch {
    // The memory below is cleared anyway; the cookie goes with a later
    // successful logout or its own expiry.
  } finally {
    clearSession();
  }
}

// --- refresh ----------------------------------------------------------------

export type RefreshResult =
  | { readonly ok: true; readonly session: Session }
  | {
      readonly ok: false;
      /** `session_ended`: the API said 401, so the session is gone for good. */
      readonly reason: "session_ended" | "unavailable";
    };

const REFRESH_LOCK = "cadence-session-refresh";

async function refreshNow(): Promise<RefreshResult> {
  try {
    const session = await readSession(await post("refresh"));
    setSession(session);
    return { ok: true, session };
  } catch (error) {
    if (error instanceof ApiError && error.kind === "unauthorized") {
      // Definitive: the handler has already cleared the cookies.
      clearSession();
      return { ok: false, reason: "session_ended" };
    }
    // 429, 503, network: transient. The current session, if any, is kept.
    return { ok: false, reason: "unavailable" };
  }
}

let inFlight: Promise<RefreshResult> | null = null;

/**
 * Rotates the refresh cookie and returns a new access token.
 *
 * - ONE shared in-flight call per tab: however many callers ask while it is
 *   running (the 401 middleware, the proactive timer, React's double mount in
 *   development), they all await the same promise, never parallel refreshes;
 * - a Web Lock across tabs: the cookie is shared by every tab of the browser,
 *   and refresh tokens rotate, so two tabs refreshing at the same instant
 *   would both send the same token and the loser would log everyone out.
 *   Taking the lock first makes the second tab send the cookie the first one
 *   just received.
 */
export function refreshSession(): Promise<RefreshResult> {
  inFlight ??= (
    typeof navigator !== "undefined" && "locks" in navigator
      ? navigator.locks.request(REFRESH_LOCK, refreshNow)
      : refreshNow()
  ).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

let restoreStarted = false;

/**
 * Called once when the app loads: asks the cookie for a session. Whatever
 * happens, the store leaves "loading" (a failure means "not signed in").
 */
export function restoreSession(): void {
  if (restoreStarted) return;
  restoreStarted = true;
  void refreshSession().then(() => {
    if (getSessionSnapshot().status === "loading") clearSession();
  });
}
