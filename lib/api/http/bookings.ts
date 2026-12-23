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

/**
 * Creates a booking: ONE call for every type. A flight carries its travelers
 * in its legs; any other type sends `travelers` (the API writes the booking
 * and its assignments in one transaction, so a failure leaves nothing behind
 * and there is nothing to undo or retry here). A booking with no traveler is
 * refused by the API (`TRAVELERS_REQUIRED`), and by the form before that.
 */
export function useCreateBookingMutation(tripId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: (values: BookingFormValues): Promise<BookingDto> =>
      unwrap(
        apiClient.POST("/trips/{tripId}/bookings", {
          params: { path: { tripId } },
          body: toCreateBookingBody(values),
        }),
      ),
    onSettled: () => refreshTrip(queryClient, user?.id, tripId),
  });
}

export interface UpdateBookingInput {
  booking: BookingView;
  values: BookingFormValues;
  /** A non-flight's current assignments (read before the form opened), to tell whether the user changed them. */
  assignments: readonly BookingTravelerDto[];
}

/**
 * Edits a booking with ONE call carrying only what the user changed. Travelers
 * are sent only when the user changed them (the API leaves assignments alone
 * otherwise, whatever else is edited); a flight's travelers live in its legs,
 * which are sent only when a leg, the travelers or the confirmation changed.
 * Nothing changed, nothing sent.
 */
export function useUpdateBookingMutation(tripId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      booking,
      values,
      assignments,
    }: UpdateBookingInput): Promise<void> => {
      const body = toUpdateBookingBody(values, booking, assignments);
      if (Object.keys(body).length === 0) return;
      await unwrap(
        apiClient.PATCH("/trips/{tripId}/bookings/{bookingId}", {
          params: { path: { tripId, bookingId: booking.id } },
          body,
        }),
      );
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
