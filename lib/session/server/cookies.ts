import "server-only";
import type { NextResponse } from "next/server";
import { fromIso, now } from "@/lib/time";
import {
  PRESENCE_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
} from "../config";

// The two session cookies, written and cleared ONLY here.
//
//   cadence_refresh  the refresh token. httpOnly, SameSite=Strict,
//                    Path=/api/session, Secure in production.
//   cadence_session  a token-free "a session exists" hint for proxy.ts, with
//                    Path=/ (see PRESENCE_COOKIE_NAME). httpOnly too, since no
//                    script needs it; Lax, so a link followed from another
//                    site still lands on the app instead of bouncing to /login.

const isProduction = process.env.NODE_ENV === "production";

// A skewed clock must not create a cookie that is already dead.
const MIN_MAX_AGE_SECONDS = 60;

/**
 * How long the cookies live: until the API session's `expiresAt`, the only
 * lifetime the API reports (it is the ACCESS token's expiry, about an hour).
 *
 * Consequence, on purpose: the session slides. Every refresh hands out a new
 * refresh token and restarts this clock, so a tab that stays open keeps its
 * session (the client refreshes a few minutes BEFORE expiry, see
 * components/auth/auth-provider.tsx), while a browser left idle for longer
 * than this signs out. To allow longer idle periods, change this one function.
 */
export function refreshCookieMaxAgeSeconds(expiresAt: string): number {
  const seconds = Math.floor(
    fromIso(expiresAt, "utc").diff(now("utc")).as("seconds"),
  );
  return Math.max(MIN_MAX_AGE_SECONDS, seconds);
}

export function setSessionCookies(
  response: NextResponse,
  refreshToken: string,
  expiresAt: string,
): void {
  const maxAge = refreshCookieMaxAgeSeconds(expiresAt);
  response.cookies.set({
    name: REFRESH_COOKIE_NAME,
    value: refreshToken,
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    path: REFRESH_COOKIE_PATH,
    maxAge,
  });
  response.cookies.set({
    name: PRESENCE_COOKIE_NAME,
    value: "1",
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

/** Expires both cookies, with the SAME Path they were set with (or the browser keeps them). */
export function clearSessionCookies(response: NextResponse): void {
  response.cookies.set({
    name: REFRESH_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    path: REFRESH_COOKIE_PATH,
    maxAge: 0,
  });
  response.cookies.set({
    name: PRESENCE_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
