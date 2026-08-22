import { dateKey, eachDayBetween, fromLocal } from "@/lib/time";
import type { Booking, BookingType } from "@/lib/api/types";

const BOOKING_TYPE_LABEL: Record<BookingType, string> = {
  flight: "Flight",
  train: "Train",
  lodging: "Lodging",
  restaurant: "Restaurant",
  activity: "Activity",
  transport: "Transport",
};

export function bookingTypeLabel(type: BookingType): string {
  return BOOKING_TYPE_LABEL[type];
}

/** "Europe/Helsinki" -> "Helsinki" — a short display label, not a computation. */
export function formatZoneLabel(ianaZone: string): string {
  return ianaZone.split("/").pop()?.replace(/_/g, " ") ?? ianaZone;
}

export type BookingSpanPosition = "single" | "start" | "continuation" | "end";

/**
 * Every calendar day, in `anchorZone`, that a booking's span touches, from
 * start to end inclusive — e.g. a hotel booked from the 5th to the 8th
 * touches four days, not just the 5th. `anchorZone` should be the trip's
 * own zone (see the day-grouping comment in app/trips/[id]/page.tsx), so a
 * booking lands on the destination's calendar days regardless of which
 * zone it happens to be recorded in.
 */
export function bookingDayKeys(booking: Booking, anchorZone: string): string[] {
  const start = fromLocal({
    local: booking.startLocal,
    ianaZone: booking.ianaZone,
  }).setZone(anchorZone);

  if (!booking.endLocal) {
    return [dateKey(start)];
  }

  const end = fromLocal({
    local: booking.endLocal,
    ianaZone: booking.endIanaZone ?? booking.ianaZone,
  }).setZone(anchorZone);

  const startKey = dateKey(start);
  const endKey = dateKey(end);
  return startKey === endKey
    ? [startKey]
    : eachDayBetween(startKey, endKey, anchorZone).map(dateKey);
}

/** Where `dayKeyValue` falls within a booking's span — drives start/continuation/end styling. */
export function bookingSpanPosition(
  spanKeys: string[],
  dayKeyValue: string,
): BookingSpanPosition {
  if (spanKeys.length === 1) {
    return "single";
  }
  const index = spanKeys.indexOf(dayKeyValue);
  if (index === 0) return "start";
  if (index === spanKeys.length - 1) return "end";
  return "continuation";
}
