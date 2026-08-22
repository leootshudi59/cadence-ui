import { bookingDayKeys } from "./bookings";
import type { Booking, Trip, Violation } from "./api/types";
import { dateKey, eachDayBetween, type Instant } from "./time";

export interface TripDayGrouping {
  /** The trip's own calendar days, anchored to trip.ianaZone. */
  days: Instant[];
  dayKeys: Set<string>;
  bookingsWithSpans: { booking: Booking; spanKeys: string[] }[];
  /** Bookings whose span never touches one of the trip's own days. */
  unscheduledBookings: Booking[];
  /**
   * Every violation placed in exactly ONE bucket: a day's dateKey,
   * "unscheduled", or "trip" (no related booking at all, or every related
   * id is dangling). Keyed by earliest trip day touched by any related
   * booking's span.
   */
  violationsByPlace: Map<string, Violation[]>;
}

/**
 * The day-by-day assignment shared by the trip detail timeline and the mini
 * calendar (see components/trips/trip-mini-calendar.tsx) — extracted from
 * app/trips/[id]/page.tsx (step 12's single-assignment fix) so both read
 * the exact same bucketing instead of two call sites independently deciding
 * which day a violation belongs to.
 */
export function buildTripDayGrouping(
  trip: Trip,
  bookings: Booking[],
): TripDayGrouping {
  const days = eachDayBetween(trip.startDate, trip.endDate, trip.ianaZone);
  const dayKeys = new Set(days.map((day) => dateKey(day)));

  const bookingsWithSpans = bookings.map((booking) => ({
    booking,
    spanKeys: bookingDayKeys(booking, trip.ianaZone),
  }));

  const unscheduledBookings = bookingsWithSpans
    .filter(({ spanKeys }) => !spanKeys.some((key) => dayKeys.has(key)))
    .map(({ booking }) => booking);

  const bookingsById = new Map(
    bookings.map((booking) => [booking.id, booking]),
  );
  const spanKeysByBookingId = new Map(
    bookingsWithSpans.map(({ booking, spanKeys }) => [booking.id, spanKeys]),
  );
  const dayOrder = new Map(days.map((day, index) => [dateKey(day), index]));

  const violationsByPlace = new Map<string, Violation[]>();
  for (const violation of trip.violations) {
    const relatedBookings = violation.relatedBookingIds
      .map((bookingId) => bookingsById.get(bookingId))
      .filter((booking): booking is Booking => booking != null);

    let place = "trip";
    if (relatedBookings.length > 0) {
      let earliestDayKey: string | undefined;
      let earliestOrder = Infinity;
      for (const booking of relatedBookings) {
        for (const key of spanKeysByBookingId.get(booking.id) ?? []) {
          const order = dayOrder.get(key);
          if (order !== undefined && order < earliestOrder) {
            earliestOrder = order;
            earliestDayKey = key;
          }
        }
      }
      place = earliestDayKey ?? "unscheduled";
    }

    const bucket = violationsByPlace.get(place);
    if (bucket) {
      bucket.push(violation);
    } else {
      violationsByPlace.set(place, [violation]);
    }
  }

  return {
    days,
    dayKeys,
    bookingsWithSpans,
    unscheduledBookings,
    violationsByPlace,
  };
}
