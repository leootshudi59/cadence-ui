import { dateKey, eachDayBetween, fromLocal } from "@/lib/time";

// The booking type's label now lives with the adapters (the one place that
// knows the API's types); re-exported so existing imports keep working.
export { bookingTypeLabel } from "@/lib/api/http/adapters/booking";

/** "Europe/Helsinki" -> "Helsinki" — a short display label, not a computation. */
export function formatZoneLabel(ianaZone: string): string {
  return ianaZone.split("/").pop()?.replace(/_/g, " ") ?? ianaZone;
}

export type BookingSpanPosition = "single" | "start" | "continuation" | "end";

/** What a day span needs from a booking: its local times and their zones. */
interface BookingSpan {
  startLocal: string;
  ianaZone: string;
  endLocal?: string | null | undefined;
  endIanaZone?: string | null | undefined;
}

/**
 * Every calendar day, in `anchorZone`, that a booking's span touches, from
 * start to end inclusive — e.g. a hotel booked from the 5th to the 8th
 * touches four days, not just the 5th. `anchorZone` should be the trip's
 * own zone (see lib/trip-day-grouping.ts), so a booking lands on the
 * destination's calendar days regardless of which zone it happens to be
 * recorded in. An end that would fall before the start is read as no end.
 */
export function bookingDayKeys(
  booking: BookingSpan,
  anchorZone: string,
): string[] {
  const start = fromLocal({
    local: booking.startLocal,
    ianaZone: booking.ianaZone,
  }).setZone(anchorZone);
  const startKey = dateKey(start);

  if (!booking.endLocal) {
    return [startKey];
  }

  const end = fromLocal({
    local: booking.endLocal,
    ianaZone: booking.endIanaZone ?? booking.ianaZone,
  }).setZone(anchorZone);
  const endKey = dateKey(end);

  if (endKey <= startKey) {
    return [startKey];
  }
  return eachDayBetween(startKey, endKey, anchorZone).map(dateKey);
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
