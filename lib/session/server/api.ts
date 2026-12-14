import "server-only";
import createClient from "openapi-fetch";
import type { paths } from "@/lib/api/generated/schema";
import { unwrap } from "@/lib/api/http/unwrap";
import { apiBaseUrl } from "./route";

// The route handlers' own client of cadence-api's /auth routes: the same
// generated, typed contract as the browser's client (lib/api/http/client.ts),
// but with NO session middleware: it carries the credentials of the call it
// is making, never a stored token.

const authApi = createClient<paths>({
  baseUrl: apiBaseUrl,
  // Never cache an auth answer in Next's data cache.
  cache: "no-store",
});

// A hung API must not hang the visitor: the same 8 s order as the API's own
// upstream timeout, with a little room.
const TIMEOUT_MS = 10_000;
const signal = () => AbortSignal.timeout(TIMEOUT_MS);

export function apiLogin(email: string, password: string) {
  return unwrap(
    authApi.POST("/auth/login", {
      body: { email, password },
      signal: signal(),
    }),
  );
}

export function apiRefresh(refreshToken: string) {
  return unwrap(
    authApi.POST("/auth/refresh", { body: { refreshToken }, signal: signal() }),
  );
}

export function apiLogout(accessToken: string, refreshToken: string) {
  return unwrap(
    authApi.POST("/auth/logout", {
      body: { refreshToken },
      headers: { authorization: `Bearer ${accessToken}` },
      signal: signal(),
    }),
  );
}

export function apiSignup(email: string, password: string) {
  return unwrap(
    authApi.POST("/auth/signup", {
      body: { email, password },
      signal: signal(),
    }),
  );
}

export function apiVerify(email: string, code: string) {
  return unwrap(
    authApi.POST("/auth/verify", { body: { email, code }, signal: signal() }),
  );
}

export function apiResend(email: string) {
  return unwrap(
    authApi.POST("/auth/signup/resend", { body: { email }, signal: signal() }),
  );
}
