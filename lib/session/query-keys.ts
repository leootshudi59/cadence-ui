/**
 * The key of a query whose answer depends on WHO is signed in (anything the
 * API scopes to the caller: trips, bookings, profiles...):
 *
 *   userScopedKey(userId, "trips")           -> ["trips", userId]
 *   userScopedKey(userId, "trips", tripId)   -> ["trips", userId, tripId]
 *
 * Domain first, as ever (so `invalidateQueries({ queryKey: ["trips"] })` still
 * reaches every trips query), then the user id, then the rest. Two users can
 * never share a cache entry, even in the instant before the cache is cleared
 * on sign-out or user change (components/auth/auth-provider.tsx).
 *
 * A signed-out caller gets a key that no real user id can equal; such a query
 * is `enabled: false` anyway.
 */
export function userScopedKey(
  userId: string | undefined,
  domain: string,
  ...rest: readonly unknown[]
): readonly unknown[] {
  return [domain, userId ?? "signed-out", ...rest];
}
