// Which pages are reachable without a session. Shared by proxy.ts (the
// optimistic redirect) and the client AuthGate, so the two can never disagree.

const PUBLIC_PATHS: ReadonlySet<string> = new Set([
  "/login",
  "/signup",
  "/signup/verify",
  "/health",
]);

export function isPublicPath(pathname: string): boolean {
  const normalized =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return PUBLIC_PATHS.has(normalized);
}
