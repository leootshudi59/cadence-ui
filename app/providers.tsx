"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { AuthProvider } from "@/components/auth/auth-provider";

// Query key convention: a readonly array starting with the resource's
// domain, matching a lib/api module name, e.g. ["trips"] for a list or
// ["trips", tripId] for a detail. This keeps invalidation scoped and
// predictable: queryClient.invalidateQueries({ queryKey: ["trips"] })
// invalidates every trips query, list and detail alike.
//
// User-scoped keys (step 48): anything the API answers PER SIGNED-IN USER
// puts the user's id right after the domain, built with userScopedKey() from
// lib/session/query-keys.ts, e.g. ["trips", userId] or
// ["trips", userId, tripId]. The domain still comes first, so the invalidation
// above is unchanged; the id means two users can never share a cache entry.
// On top of that the whole cache is CLEARED whenever a signed-in session ends
// or the user changes (AuthProvider), so nothing outlives its owner. Queries
// that need a session are `enabled` only once `useAuth().status` is
// "authenticated". The mock queries in lib/api/queries.ts are not user-scoped
// yet (the mocks are one fixed user) and move to this convention, one screen
// at a time, as they move to the real API.

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}
