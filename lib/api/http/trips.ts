"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useAuth } from "@/components/auth/use-auth";
import { userScopedKey } from "@/lib/session/query-keys";
import { toParticipantViews, toTripView, toTripViews } from "./adapters/trip";
import type { ParticipantDto, TravelerDto, TripDto } from "./adapters/trip";
import { apiClient } from "./client";
import { ApiError } from "./errors";
import { retryTransientOnly } from "./retry";
import { unwrap } from "./unwrap";

// Key convention (app/providers.tsx): domain first, then the signed-in user's
// id, then the rest:
//   ["trips", userId]                          the list
//   ["trips", userId, tripId]                  one trip
//   ["trips", userId, tripId, "participants"]  its participants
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

function fetchParticipants(
  tripId: string,
  signal: AbortSignal,
): Promise<ParticipantDto[]> {
  return unwrap(
    apiClient.GET("/trips/{tripId}/participants", {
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
 * `GET /trips/{id}/participants` as view models. Names come from the
 * travelers the account controls (`travelers`); anyone else shows as a neutral
 * "Traveler" (the API does not expose other people's names).
 */
export function useTripParticipantsQuery(
  tripId: string,
  travelers: readonly TravelerDto[] | undefined,
) {
  const { status, user } = useAuth();
  const query = useQuery({
    queryKey: userScopedKey(user?.id, "trips", tripId, "participants"),
    queryFn: ({ signal }) => fetchParticipants(tripId, signal),
    enabled: status === "authenticated" && isUuid(tripId),
    retry: retryTransientOnly,
  });
  return {
    ...query,
    // undefined until BOTH the participants and the travelers are known
    participants:
      query.data && travelers
        ? toParticipantViews(query.data, travelers)
        : undefined,
  };
}

export interface CreateTripInput {
  title: string;
  /** Three-letter airport code: the destination the API can resolve today. */
  iataCode: string;
  /** Local calendar dates at the destination ("YYYY-MM-DD"). */
  startDate: string;
  endDate: string;
}

/** The trip could not be fully set up (see useCreateTripMutation). */
export class TripSetupError extends Error {
  constructor(message: string, cause: unknown) {
    super(message, { cause });
    this.name = "TripSetupError";
  }
}

/**
 * Creates a trip and adds the signed-in user's own traveler to it as the
 * OWNER participant: the API does not do that by itself, and a trip with no
 * participant would have nobody to assign bookings to.
 *
 * Two documented calls (POST /trips, POST /trips/{id}/participants), so a
 * failure of the second leaves a trip with no participants. It is removed
 * again (DELETE /trips/{id}) so the outcome is "created" or "nothing", and a
 * TripSetupError says which; if even that cleanup fails the message says the
 * trip may still be listed.
 *
 * A 422 from the FIRST call is an ApiError `unprocessable`: the API could not
 * place the destination (the form checks the date order itself, so a reversed
 * range, the API's other 422, never gets that far).
 */
export function useCreateTripMutation(ownTravelerId: string | undefined) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (input: CreateTripInput): Promise<TripDto> => {
      if (ownTravelerId === undefined) {
        throw new TripSetupError(
          "Your profile is not complete yet, so a trip cannot be created.",
          undefined,
        );
      }

      const trip = await unwrap(
        apiClient.POST("/trips", {
          body: {
            title: input.title,
            destination: { source: "iata", iataCode: input.iataCode },
            startDate: input.startDate,
            endDate: input.endDate,
          },
        }),
      );

      try {
        await unwrap(
          apiClient.POST("/trips/{tripId}/participants", {
            params: { path: { tripId: trip.id } },
            body: {
              travelerId: ownTravelerId,
              role: "owner",
              inviteStatus: "accepted",
            },
          }),
        );
      } catch (cause) {
        const removed = await unwrap(
          apiClient.DELETE("/trips/{tripId}", {
            params: { path: { tripId: trip.id } },
          }),
        ).then(
          () => true,
          () => false,
        );
        throw new TripSetupError(
          removed
            ? "The trip could not be set up, so it was not created. Try again."
            : "The trip could not be set up and may still appear in your list.",
          cause,
        );
      }
      return trip;
    },
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: userScopedKey(user?.id, "trips"),
      }),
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

/** True when a failure means "the API could not place this destination". */
export function isUnplaceableDestination(error: unknown): boolean {
  return error instanceof ApiError && error.kind === "unprocessable";
}
