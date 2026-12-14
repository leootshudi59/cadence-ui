"use client";

import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useAuth } from "@/components/auth/use-auth";
import type { BookingFormValues } from "@/lib/schemas/booking-form";
import { userScopedKey } from "@/lib/session/query-keys";
import {
  toBookingViews,
  toViolationViews,
  worstSeverity,
  type ViolationSeverity,
  type BookingDto,
  type BookingTravelerDto,
  type BookingView,
  type ViolationDto,
} from "./adapters/booking";
import {
  toCreateBookingBody,
  toUpdateBookingBody,
} from "./adapters/booking-input";
import { apiClient } from "./client";
import { retryTransientOnly } from "./retry";
import { isValidTripId } from "./trips";
import { unwrap } from "./unwrap";

// Keys (app/providers.tsx): domain first, then the user, then the rest:
//   ["trips", userId, tripId, "bookings"]                       the bookings
//   ["trips", userId, tripId, "bookings", bookingId, "travelers"]  who is on one
//   ["trips", userId, tripId, "violations"]                     the alerts
// Everything under ["trips", userId, tripId] is therefore refreshed together.

function fetchBookings(
  tripId: string,
  signal: AbortSignal,
): Promise<BookingDto[]> {
  return unwrap(
    apiClient.GET("/trips/{tripId}/bookings", {
      params: { path: { tripId } },
      signal,
    }),
  );
}

function fetchViolations(
  tripId: string,
  signal: AbortSignal,
): Promise<ViolationDto[]> {
  return unwrap(
    apiClient.GET("/trips/{tripId}/violations", {
      params: { path: { tripId } },
      signal,
    }),
  );
}

function fetchBookingTravelers(
  bookingId: string,
  signal?: AbortSignal,
): Promise<BookingTravelerDto[]> {
  return unwrap(
    apiClient.GET("/bookings/{bookingId}/travelers", {
      params: { path: { bookingId } },
      ...(signal ? { signal } : {}),
    }),
  );
}

/** `GET /trips/{id}/bookings` as view models (times in each endpoint's own zone). */
export function useBookingsQuery(tripId: string) {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: userScopedKey(user?.id, "trips", tripId, "bookings"),
    queryFn: ({ signal }) => fetchBookings(tripId, signal),
    select: toBookingViews,
    enabled: status === "authenticated" && isValidTripId(tripId),
    retry: retryTransientOnly,
  });
}

/**
 * `GET /trips/{id}/violations`: computed by the API on every read (nothing is
 * stored), with the API's own rule ids, severities, messages and anchors.
 */
export function useTripViolationsQuery(tripId: string) {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: userScopedKey(user?.id, "trips", tripId, "violations"),
    queryFn: ({ signal }) => fetchViolations(tripId, signal),
    select: toViolationViews,
    enabled: status === "authenticated" && isValidTripId(tripId),
    retry: retryTransientOnly,
  });
}

function combineSeverities(
  results: readonly {
    data: ViolationDto[] | undefined;
    isError: boolean;
  }[],
) {
  return {
    results: results.map((result) => ({
      severity: result.data ? worstSeverity(result.data) : undefined,
      loaded: result.data !== undefined,
      failed: result.isError,
    })),
  };
}

/**
 * The worst alert of EACH of several trips, for the /calendar chips: one
 * violations request per trip, run in parallel and sharing the cache entries
 * of the trip cards and the trip page (same keys). Fine at family scale; a
 * batch route would replace it (CADENCE.md step 50, next step 77).
 * `severities[i]` belongs to `tripIds[i]`.
 */
export function useTripsWorstSeverities(tripIds: readonly string[]): {
  severities: readonly {
    severity: ViolationSeverity | undefined;
    loaded: boolean;
    failed: boolean;
  }[];
} {
  const { status, user } = useAuth();
  return useQueries({
    queries: tripIds.map((tripId) => ({
      queryKey: userScopedKey(user?.id, "trips", tripId, "violations"),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchViolations(tripId, signal),
      enabled: status === "authenticated" && isValidTripId(tripId),
      retry: retryTransientOnly,
    })),
    combine: (results) => ({ severities: combineSeverities(results).results }),
  });
}

/**
 * Who is assigned to a booking. A flight carries its travelers in its legs;
 * every other type has them only here (the booking response does not).
 */
export function useBookingTravelersQuery(
  tripId: string,
  bookingId: string,
  enabled = true,
) {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: userScopedKey(
      user?.id,
      "trips",
      tripId,
      "bookings",
      bookingId,
      "travelers",
    ),
    queryFn: ({ signal }) => fetchBookingTravelers(bookingId, signal),
    enabled: enabled && status === "authenticated",
    retry: retryTransientOnly,
  });
}

/** After ANY booking change: the trip's bookings, violations and travelers, and the trips list. */
async function refreshTrip(
  queryClient: QueryClient,
  userId: string | undefined,
  tripId: string,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: userScopedKey(userId, "trips", tripId),
    }),
    queryClient.invalidateQueries({
      queryKey: userScopedKey(userId, "trips"),
      exact: true,
    }),
  ]);
}

/** The booking could not be fully set up or changed (see the mutations below). */
export class BookingSetupError extends Error {
  constructor(message: string, cause: unknown) {
    super(message, { cause });
    this.name = "BookingSetupError";
  }
}

/**
 * Creates a booking. A flight carries its travelers in its legs, so that is
 * one call. Any other type is created first and its travelers are assigned
 * one by one (`POST /bookings/{id}/travelers`: creating it does not assign
 * anyone); if an assignment fails the booking is deleted again, so a booking
 * never exists half-assigned (the same all-or-nothing as creating a trip).
 */
export function useCreateBookingMutation(tripId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (values: BookingFormValues): Promise<BookingDto> => {
      const booking = await unwrap(
        apiClient.POST("/trips/{tripId}/bookings", {
          params: { path: { tripId } },
          body: toCreateBookingBody(values),
        }),
      );

      if (values.type !== "flight") {
        try {
          for (const travelerId of values.travelerIds) {
            await unwrap(
              apiClient.POST("/bookings/{bookingId}/travelers", {
                params: { path: { bookingId: booking.id } },
                body: { travelerId },
              }),
            );
          }
        } catch (cause) {
          const removed = await unwrap(
            apiClient.DELETE("/trips/{tripId}/bookings/{bookingId}", {
              params: { path: { tripId, bookingId: booking.id } },
            }),
          ).then(
            () => true,
            () => false,
          );
          throw new BookingSetupError(
            removed
              ? "The booking could not be assigned to its travelers, so it was not created. Try again."
              : "The booking could not be assigned to its travelers and may still appear in the timeline.",
            cause,
          );
        }
      }
      return booking;
    },
    onSettled: () => refreshTrip(queryClient, user?.id, tripId),
  });
}

async function syncAssignments(
  bookingId: string,
  travelerIds: readonly string[],
): Promise<void> {
  const current = await fetchBookingTravelers(bookingId);
  const wanted = new Set(travelerIds);
  const present = new Set(current.map((assignment) => assignment.travelerId));

  // Add first, then remove: a booking is never left with nobody on it.
  for (const travelerId of travelerIds) {
    if (!present.has(travelerId)) {
      await unwrap(
        apiClient.POST("/bookings/{bookingId}/travelers", {
          params: { path: { bookingId } },
          body: { travelerId },
        }),
      );
    }
  }
  for (const assignment of current) {
    if (!wanted.has(assignment.travelerId)) {
      await unwrap(
        apiClient.DELETE(
          "/bookings/{bookingId}/travelers/{bookingTravelerId}",
          {
            params: {
              path: { bookingId, bookingTravelerId: assignment.id },
            },
          },
        ),
      );
    }
  }
}

export interface UpdateBookingInput {
  booking: BookingView;
  values: BookingFormValues;
}

/**
 * Edits a booking: only the fields that changed (a flight resends its merged
 * legs, which carry its travelers), then, for a non-flight, brings its
 * assignments to the chosen travelers.
 */
export function useUpdateBookingMutation(tripId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      booking,
      values,
    }: UpdateBookingInput): Promise<void> => {
      const body = toUpdateBookingBody(values, booking);
      if (Object.keys(body).length > 0) {
        await unwrap(
          apiClient.PATCH("/trips/{tripId}/bookings/{bookingId}", {
            params: { path: { tripId, bookingId: booking.id } },
            body,
          }),
        );
      }
      if (booking.type !== "flight") {
        try {
          await syncAssignments(booking.id, values.travelerIds);
        } catch (cause) {
          throw new BookingSetupError(
            "The booking was saved, but its travelers could not all be updated. Check the booking and try again.",
            cause,
          );
        }
      }
    },
    onSettled: () => refreshTrip(queryClient, user?.id, tripId),
  });
}

/** `DELETE /trips/{id}/bookings/{id}`. */
export function useDeleteBookingMutation(tripId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: (bookingId: string) =>
      unwrap(
        apiClient.DELETE("/trips/{tripId}/bookings/{bookingId}", {
          params: { path: { tripId, bookingId } },
        }),
      ),
    onSettled: () => refreshTrip(queryClient, user?.id, tripId),
  });
}
