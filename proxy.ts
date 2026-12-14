import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_PATH, PRESENCE_COOKIE_NAME } from "@/lib/session/config";
import { isPublicPath } from "@/lib/session/routes";

// Next 16's name for what used to be `middleware.ts`.
//
// An OPTIMISTIC check, as the Next authentication guide prescribes for a
// proxy: it only looks whether the session cookie is present, never calls the
// API and never decodes a token. A page request to an app route without it is
// redirected to /login. This is a convenience, not security: the API is the
// real authority (every data call needs a valid bearer), and a stale or forged
// cookie gets the visitor a loading skeleton, one failed refresh and the same
// redirect, never any data.
//
// It reads the token-free presence cookie, not the refresh cookie itself: the
// refresh cookie is scoped to Path=/api/session, so the browser never sends it
// with a page request (see lib/session/config.ts).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublicPath(pathname) || request.cookies.has(PRESENCE_COOKIE_NAME)) {
    return NextResponse.next();
  }
  return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
}

// Pages only: the route handlers (/api/*) do their own checks, and Next's own
// assets and static files must never be redirected.
export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpe?g|gif|svg|webp|ico|txt|xml|css|js|map|woff2?)$).*)",
  ],
};
