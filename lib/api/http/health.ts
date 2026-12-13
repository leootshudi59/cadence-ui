"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "./client";
import { unwrap } from "./unwrap";

export interface HealthCheck {
  /** The API's own answer to `GET /health`. */
  ok: boolean;
  /** The API's clock, a UTC ISO-8601 instant. */
  at: string;
  /** Browser-measured round trip, in milliseconds. */
  roundTripMs: number;
}

export async function fetchHealth(signal: AbortSignal): Promise<HealthCheck> {
  const startedAt = performance.now();
  const health = await unwrap(apiClient.GET("/health", { signal }));
  return { ...health, roundTripMs: Math.round(performance.now() - startedAt) };
}

// Key convention (app/providers.tsx): domain first.
export function useHealthQuery() {
  return useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => fetchHealth(signal),
    // A health check must report what is happening right now, not hide a
    // failure behind TanStack's default 3 retries with backoff.
    retry: false,
  });
}
