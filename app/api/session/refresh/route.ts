import type { NextRequest } from "next/server";
import { REFRESH_COOKIE_NAME } from "@/lib/session/config";
import { apiRefresh } from "@/lib/session/server/api";
import { clearSessionCookies } from "@/lib/session/server/cookies";
import { errorResponse, json, sessionJson } from "@/lib/session/server/respond";
import { handleSessionRoute } from "@/lib/session/server/route";

// Reads the httpOnly cookie, rotates it (the API hands out a new refresh
// token, which replaces the cookie) and returns a new access token. The
// request carries no body: the cookie IS the credential.
export function POST(request: NextRequest) {
  return handleSessionRoute(request, async () => {
    const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
    if (!refreshToken) {
      const response = json({ error: "Unauthorized" }, 401);
      clearSessionCookies(response); // drop a stale presence hint too
      return response;
    }

    try {
      return sessionJson(await apiRefresh(refreshToken));
    } catch (error) {
      const response = errorResponse(error);
      // Only a DEFINITIVE answer ends the session. A 503 or a 429 says
      // nothing about the token, and clearing the cookie there would sign
      // out a user because of an outage.
      if (response.status === 401) clearSessionCookies(response);
      return response;
    }
  });
}
