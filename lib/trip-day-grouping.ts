import { bookingDayKeys } from "./bookings";
import type { BookingView, ViolationView } from "./api/http/adapters/booking";
import { dateKey, eachDayBetween, fromIso, type Instant } from "./time";

export interface TripDayGrouping {
  /** The trip's own calendar days, anchored to the trip's zone. */
  days: Instant[];
  dayKeys: Set<string>;
  bookingsWithSpans: { booking: BookingView; spanKeys: string[] }[];
  /** Bookings whose span never touches one of the trip's own days. */
  unscheduledBookings: BookingView[];
  /**
   * Every violation placed in exactly ONE bucket: a day's dateKey,
   * "unscheduled", or "trip" (Trip-level). See placeViolation.
   */
  violationsByPlace: Map<string, ViolationView[]>;
}

interface PlacementContext {
  dayKeys: ReadonlySet<string>;
  dayOrder: ReadonlyMap<string, number>;
  spanKeysByBookingId: ReadonlyMap<string, readonly string[]>;
}

/** The earliest of the trip's own days a booking touches, if any. */
function earliestTripDay(
  spanKeys: readonly string[],
  context: PlacementContext,
): string | undefined {
  let earliest: string | undefined;
  let earliestOrder = Infinity;
  for (const key of spanKeys) {
    const order = context.dayOrder.get(key);
    if (order !== undefined && order < earliestOrder) {
      earliestOrder = order;
      earliest = key;
    }
  }
  return earliest;
}

/**
 * The bucket one violation belongs to, always exactly one:
 *
 *  1. by its ANCHOR, as the API gave it:
 *       date       -> that day
 *       date-range -> its first day
 *       instant    -> the instant's LOCAL date in the anchor's own zone
 *       booking    -> the earliest trip day that booking touches ("unscheduled"
 *                     if it touches none)
 *     A date that is not one of the trip's days (or a booking the page does
 *     not know) places nothing: the next step decides.
 *  2. else by `relatedBookingIds`: the earliest trip day any of the known
 *     related bookings touches ("unscheduled" if they exist but touch none);
 *  3. else "trip" (Trip-level issues).
 */
export function placeViolation(
  violation: ViolationView,
  context: PlacementContext,
): string {
  const anchor = violation.anchor;
  if (anchor !== undefined) {
    let key: string | undefined;
    switch (anchor.kind) {
      case "date":
        key = anchor.date;
        break;
      case "date-range":
        key = anchor.from;
        break;
      case "instant":
        key = dateKey(fromIso(anchor.at, anchor.ianaZone));
        break;
      case "booking": {
        const spanKeys = context.spanKeysByBookingId.get(anchor.bookingId);
        if (spanKeys !== undefined) {
          return earliestTripDay(spanKeys, context) ?? "unscheduled";
        }
        break;
      }
    }
    if (key !== undefined && context.dayKeys.has(key)) return key;
  }

  const related = violation.relatedBookingIds
    .map((id) => context.spanKeysByBookingId.get(id))
    .filter((keys): keys is string[] => keys !== undefined);
  if (related.length > 0) {
    let best: string | undefined;
    let bestOrder = Infinity;
    for (const spanKeys of related) {
      const day = earliestTripDay(spanKeys, context);
      const order = day === undefined ? undefined : context.dayOrder.get(day);
      if (day !== undefined && order !== undefined && order < bestOrder) {
        best = day;
        bestOrder = order;
      }
    }
    return best ?? "unscheduled";
  }

  return "trip";
}

/**
 * The day-by-day assignment shared by the trip detail timeline, the mini
 * calendar and the hero (so none of them can disagree about which day a
 * booking or an alert belongs to): the trip's own days, each booking's span of
 * days in the TRIP's zone (a booking is still shown in its own zone, but the
 * day it belongs to is judged from one consistent zone), the bookings outside
 * every trip day ("unscheduled"), and every violation in exactly one bucket.
 */
export function buildTripDayGrouping(
  trip: { startDate: string; endDate: string; ianaZone: string },
  bookings: readonly BookingView[],
  violations: readonly ViolationView[],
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

  const context: PlacementContext = {
    dayKeys,
    dayOrder: new Map(days.map((day, index) => [dateKey(day), index])),
    spanKeysByBookingId: new Map(
      bookingsWithSpans.map(({ booking, spanKeys }) => [booking.id, spanKeys]),
    ),
  };

  const violationsByPlace = new Map<string, ViolationView[]>();
  for (const violation of violations) {
    const place = placeViolation(violation, context);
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
