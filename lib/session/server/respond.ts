import "server-only";
import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api/http/errors";
import { SIGNUP_REJECTION_MESSAGES } from "../config";
import type { SessionResponse } from "../schemas";
import { setSessionCookies } from "./cookies";

// Every answer of every session route handler goes through here, so every
// one of them is `Cache-Control: no-store`, and none can carry more than the
// fields chosen below.

const NO_STORE = { "Cache-Control": "no-store" } as const;

export function json(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export function noContent(): NextResponse {
  return new NextResponse(null, { status: 204, headers: NO_STORE });
}

/**
 * The browser gets the access token, its expiry and the user, and NOTHING
 * else: the refresh token is moved into the httpOnly cookie right here and is
 * never part of a response body.
 */
export function sessionJson(
  session: SessionResponse & { refreshToken: string },
): NextResponse {
  const response = json({
    accessToken: session.accessToken,
    expiresAt: session.expiresAt,
    user: { id: session.user.id, email: session.user.email },
  } satisfies SessionResponse);
  setSessionCookies(response, session.refreshToken, session.expiresAt);
  return response;
}

/** A body that is not what the route accepts. Carries no detail on purpose. */
export class InvalidRequestError extends Error {
  constructor() {
    super("Invalid request");
    this.name = "InvalidRequestError";
  }
}

// The statuses the API documents for /auth that the browser should see as
// they are (plus 422, passed through if it ever appears).
const PASS_THROUGH = new Set([400, 401, 422, 429, 503]);

const FIXED_MESSAGES: Readonly<Record<number, string>> = {
  400: "Invalid request",
  401: "Unauthorized",
  422: "Unprocessable request",
  429: "Too many requests",
  503: "Service unavailable",
};

/**
 * Maps whatever went wrong to a status and a FIXED message, so the browser
 * can rebuild the same ApiError kinds as for a direct API call (401
 * unauthorized, 429 rate_limited, 422 unprocessable; 503 and 400 are "other"
 * with their status). Nothing from the request, the cookie or the upstream
 * answer is echoed except the two documented sign-up rejection texts.
 */
export function errorResponse(error: unknown): NextResponse {
  if (error instanceof InvalidRequestError) {
    return json({ error: FIXED_MESSAGES[400] }, 400);
  }

  if (error instanceof ApiError) {
    if (!PASS_THROUGH.has(error.status)) {
      // 500, 502, an unreadable answer, no answer at all: the API is not
      // usable right now.
      return json({ error: FIXED_MESSAGES[503] }, 503);
    }
    const upstream = error.body?.error;
    const message =
      error.status === 400 &&
      upstream !== undefined &&
      SIGNUP_REJECTION_MESSAGES.includes(upstream)
        ? upstream
        : (FIXED_MESSAGES[error.status] ?? FIXED_MESSAGES[503]);
    return json({ error: message }, error.status);
  }

  // A bug in this code, not an upstream failure. Only the error's NAME is
  // logged: its message or stack could carry a request value.
  console.error(
    `session route: unexpected ${error instanceof Error ? error.name : "failure"}`,
  );
  return json({ error: "Internal error" }, 500);
}
