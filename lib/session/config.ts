// Shared, client-safe constants of the session design. Nothing secret lives
// here: it is imported by the browser code, the route handlers and proxy.ts.
//
// The session design (step 48):
//   - the web app talks only to cadence-api's /auth routes (never to an
//     identity provider), and only through the route handlers under
//     /api/session, on the server;
//   - the REFRESH token lives only in an httpOnly cookie that JavaScript can
//     never read; the ACCESS token lives only in memory (lib/session/store.ts).

/** Base path of the route handlers (app/api/session/*). */
export const SESSION_API_PATH = "/api/session";

/** The httpOnly cookie holding the refresh token. */
export const REFRESH_COOKIE_NAME = "cadence_refresh";

/**
 * Scoped to the route handlers, so the browser sends the refresh token to
 * nothing else — not to a page, not to a static file.
 */
export const REFRESH_COOKIE_PATH = SESSION_API_PATH;

/**
 * A second httpOnly cookie that carries NO secret (its value is "1"), set and
 * cleared together with the refresh cookie and with the same lifetime.
 *
 * Why it exists: the refresh cookie's Path is /api/session, so the browser
 * does not send it with a page request such as GET /trips, and proxy.ts could
 * never tell a signed-in visitor from an anonymous one. This cookie has
 * Path=/ and is only an OPTIMISTIC hint for the redirect to /login; the API
 * remains the real authority (a forged or stale hint gets a skeleton, one
 * failed refresh and a redirect, never any data).
 */
export const PRESENCE_COOKIE_NAME = "cadence_session";

export const LOGIN_PATH = "/login";
export const POST_LOGIN_PATH = "/trips";

/** Where an account with no profile (or no traveler of its own) is sent first. */
export const ONBOARDING_PATH = "/onboarding";

/** The 6-to-10 digit shape cadence-api accepts for an emailed code. */
export const EMAIL_CODE_PATTERN = /^\d{6,10}$/;

/** Password bounds enforced by cadence-api at sign-up (bcrypt's 72 BYTES). */
export const SIGNUP_PASSWORD_MIN_LENGTH = 8;
export const SIGNUP_PASSWORD_MAX_BYTES = 72;

/** Minimum wait between two sign-up code emails requested from this screen. */
export const RESEND_COOLDOWN_SECONDS = 60;

/**
 * The only 400 messages cadence-api sends for a sign-up it refuses (fixed
 * text, by design the same whatever the address). Anything else on a 400 is
 * shown as a generic message, never echoed.
 */
export const SIGNUP_REJECTION_MESSAGES: readonly string[] = [
  "Password does not meet the requirements",
  "Email address is not accepted",
];
