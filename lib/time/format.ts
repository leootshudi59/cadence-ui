import type { Instant } from "./instant";

// A booking is ALWAYS displayed in the place's timezone, never the
// browser's (PRODUCT.md). An Instant already carries its own zone, so
// these formatters never re-resolve it against the viewer's environment.

export function formatDate(instant: Instant): string {
  return instant.toFormat("d LLLL yyyy");
}

export function formatTime(instant: Instant): string {
  return instant.toFormat("HH:mm");
}

export function formatDateTime(instant: Instant): string {
  return instant.toFormat("d LLLL yyyy 'at' HH:mm");
}

export function formatMonth(instant: Instant): string {
  return instant.toFormat("LLLL yyyy");
}

/**
 * A plain "YYYY-MM-DD" calendar-day key, e.g. for grouping bookings by day
 * or matching a trip's date range. Luxon's own `toISODate()` types as
 * nullable for invalid DateTimes; every Instant here is built through
 * fromLocal/now, which already reject invalid values, so this stays a
 * plain string.
 */
export function dateKey(instant: Instant): string {
  return instant.toFormat("yyyy-LL-dd");
}
