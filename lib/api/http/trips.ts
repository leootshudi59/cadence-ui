"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/components/auth/use-auth";
import { userScopedKey } from "@/lib/session/query-keys";
import { apiClient } from "./client";
import { unwrap } from "./unwrap";

/**
 * `GET /trips` through the authenticated client: the first call that needs a
 * session. For now only /health's "Signed-in check" uses it (an empty list is
 * a fine answer); the trips screens still read the mocks until step F2.
 *
 * User-scoped key (lib/session/query-keys.ts); call it only from a component
 * that is mounted while signed in (components/health/signed-in-check.tsx), so
 * that no query for it exists when there is no session.
 */
export function useSignedInTripsCheck() {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: userScopedKey(user?.id, "trips"),
    queryFn: ({ signal }) => unwrap(apiClient.GET("/trips", { signal })),
    // Belt and braces: the caller already mounts this only when signed in.
    enabled: status === "authenticated",
    // The middleware already did the one refresh-and-replay; a failure that
    // survives it is the answer, not something to hide behind retries.
    retry: false,
  });
}
