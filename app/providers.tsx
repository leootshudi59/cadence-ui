"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

// Query key convention: a readonly array starting with the resource's
// domain, matching a lib/api module name, e.g. ["trips"] for a list or
// ["trips", tripId] for a detail. This keeps invalidation scoped and
// predictable: queryClient.invalidateQueries({ queryKey: ["trips"] })
// invalidates every trips query, list and detail alike.

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
