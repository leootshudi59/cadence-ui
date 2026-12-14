import type { NextRequest } from "next/server";
import { ApiError } from "@/lib/api/http/errors";
import { REFRESH_COOKIE_NAME } from "@/lib/session/config";
import { apiLogout, apiRefresh } from "@/lib/session/server/api";
import { clearSessionCookies } from "@/lib/session/server/cookies";
import { noContent } from "@/lib/session/server/respond";
import { handleSessionRoute } from "@/lib/session/server/route";

function bearerOf(request: NextRequest): string | null {
  const match = /^Bearer (\S+)$/i.exec(
    request.headers.get("authorization") ?? "",
  );
  return match?.[1] ?? null;
}

type Attempt = "done" | "unauthorized" | "failed";

async function attemptLogout(
  accessToken: string,
  refreshToken: string,
): Promise<Attempt> {
  try {
    await apiLogout(accessToken, refreshToken);
    return "done";
  } catch (error) {
    return error instanceof ApiError && error.kind === "unauthorized"
      ? "unauthorized"
      : "failed";
  }
}

/** Revokes the session upstream, as far as it can. Never throws. */
async function revoke(
  accessToken: string | null,
  refreshToken: string,
): Promise<void> {
  if (accessToken !== null) {
    const outcome = await attemptLogout(accessToken, refreshToken);
    if (outcome !== "unauthorized") return;
  }
  // The browser had no access token, or it had expired (the usual reason for a
  // 401 here): exchange the refresh token for a fresh session and sign THAT
  // one out, so signing out really ends the session instead of only
  // forgetting it.
  try {
    const fresh = await apiRefresh(refreshToken);
    await apiLogout(fresh.accessToken, fresh.refreshToken);
  } catch {
    // Best effort: the cookie is cleared below either way.
  }
}

// POST /auth/logout needs the access token as a bearer, so the browser sends
// it (from memory) in `Authorization`; the refresh token comes from the
// cookie. Whatever happens upstream, the cookies are cleared.
export function POST(request: NextRequest) {
  return handleSessionRoute(request, async () => {
    const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
    if (refreshToken) await revoke(bearerOf(request), refreshToken);

    const response = noContent();
    clearSessionCookies(response);
    return response;
  });
}
