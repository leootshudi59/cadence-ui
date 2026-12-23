"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useAuth } from "@/components/auth/use-auth";
import type { TripFormValues } from "@/lib/schemas/trip-form";
import { userScopedKey } from "@/lib/session/query-keys";
import { toTripView, toTripViews } from "./adapters/trip";
import type { TripDto, TripView } from "./adapters/trip";
import { toCreateTripBody, toUpdateTripBody } from "./adapters/trip-input";
import { apiClient } from "./client";
import { retryTransientOnly } from "./retry";
import { unwrap } from "./unwrap";

// Key convention (app/providers.tsx): domain first, then the signed-in user's
// id, then the rest:
//   ["trips", userId]                          the list (participants embedded)
//   ["trips", userId, tripId]                  one trip (participants embedded)
//   ["trips", userId, tripId, "bookings" | "violations", …]   see bookings.ts
// Invalidating ["trips", userId] therefore refreshes all of them at once.

const isUuid = (value: string): boolean => z.uuid().safeParse(value).success;

function fetchTrips(signal: AbortSignal): Promise<TripDto[]> {
  return unwrap(apiClient.GET("/trips", { signal }));
}

function fetchTrip(tripId: string, signal: AbortSignal): Promise<TripDto> {
  return unwrap(
    apiClient.GET("/trips/{tripId}", {
      params: { path: { tripId } },
      signal,
    }),
  );
}

/**
 * `GET /trips`: the trips visible to the signed-in user, as view models.
 * The cache holds the raw answer (shared with /health's "Signed-in check",
 * same key); `select` adapts it.
 */
export function useTripsQuery() {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: userScopedKey(user?.id, "trips"),
    queryFn: ({ signal }) => fetchTrips(signal),
    select: toTripViews,
    enabled: status === "authenticated",
    retry: retryTransientOnly,
  });
}

/**
 * `GET /trips/{id}`. An id that is not a UUID (an old bookmark of a mock trip
 * such as "trip_tokyo") cannot exist: the query stays off and the page shows
 * "not found" without a request. For a UUID, a 404 (unknown, or not visible to
 * this user: the API answers both the same) arrives as an ApiError
 * `not_found`.
 */
export function useTripQuery(tripId: string) {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: userScopedKey(user?.id, "trips", tripId),
    queryFn: ({ signal }) => fetchTrip(tripId, signal),
    select: toTripView,
    enabled: status === "authenticated" && isUuid(tripId),
    retry: retryTransientOnly,
  });
}

export function isValidTripId(tripId: string): boolean {
  return isUuid(tripId);
}

/**
 * Creates a trip: ONE call. The API adds the caller's own traveler as the
 * OWNER participant in the same transaction, so there is no second request and
 * nothing to undo. An account with no traveler of its own is refused with
 * `409 TRAVELER_REQUIRED` before anything is written (the form then sends the
 * user to /onboarding).
 *
 * Waits for the list to refresh, so the new card is already there when the
 * dialog closes.
 */
export function useCreateTripMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: (values: TripFormValues): Promise<TripDto> =>
      unwrap(apiClient.POST("/trips", { body: toCreateTripBody(values) })),
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: userScopedKey(user?.id, "trips"),
      }),
    onError: () => {
      // A refused create can mean the bootstrap data is stale (no traveler):
      // make the profile gate look again.
      void queryClient.invalidateQueries({
        queryKey: userScopedKey(user?.id, "travelers"),
      });
    },
  });
}

export interface UpdateTripInput {
  trip: TripView;
  values: TripFormValues;
}

/**
 * `PATCH /trips/{id}`: only the fields that changed (nothing changed, nothing
 * sent). A new destination, or new dates, change the trip's zone and which
 * day each booking falls on and which alerts apply, so afterwards everything
 * under the trip (its bookings and alerts) AND the trips list are refreshed,
 * awaited, so the page shows the saved trip when the dialog closes.
 */
export function useUpdateTripMutation(tripId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ trip, values }: UpdateTripInput): Promise<void> => {
      const body = toUpdateTripBody(values, trip);
      if (Object.keys(body).length === 0) return;
      await unwrap(
        apiClient.PATCH("/trips/{tripId}", {
          params: { path: { tripId } },
          body,
        }),
      );
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: userScopedKey(user?.id, "trips", tripId),
        }),
        queryClient.invalidateQueries({
          queryKey: userScopedKey(user?.id, "trips"),
          exact: true,
        }),
      ]);
    },
  });
}

/**
 * `DELETE /trips/{id}`: owner-only at the database. After it, everything
 * under the user's trips is refreshed (the deleted trip's own queries then
 * answer 404, which its page shows as "not found" if it is ever reopened).
 *
 * The invalidation is deliberately NOT awaited (no `return`): TanStack waits
 * for what `onSettled` returns before it marks the mutation as successful, and
 * in that window the deleted trip's open page would refetch, get its 404 and
 * flash "Trip not found" instead of moving on. Fire and forget, the page sees
 * the success first and leaves. (Creating a trip does the opposite on purpose:
 * it waits, so the new card is already in the list when the dialog closes.)
 */
export function useDeleteTripMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: (tripId: string) =>
      unwrap(
        apiClient.DELETE("/trips/{tripId}", {
          params: { path: { tripId } },
        }),
      ),
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: userScopedKey(user?.id, "trips"),
      });
    },
  });
}

/**
 * Kept from step 48: `GET /trips` raw, for /health's "Signed-in check". Same
 * key and data as useTripsQuery, so the two share one cache entry.
 */
export function useSignedInTripsCheck() {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: userScopedKey(user?.id, "trips"),
    queryFn: ({ signal }) => fetchTrips(signal),
    // Belt and braces: the caller already mounts this only when signed in.
    enabled: status === "authenticated",
    // The middleware already did the one refresh-and-replay; a failure that
    // survives it is the answer, not something to hide behind retries.
    retry: false,
  });
}
