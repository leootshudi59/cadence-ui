import type {
  BookingType,
  ViolationSeverity,
} from "@/lib/api/http/adapters/booking";

/**
 * Marker colors for the trip map (components/trips/trip-map.tsx). Kept as
 * plain hex, not Tailwind classes — Leaflet renders marker icons as raw
 * HTML/SVG outside the Tailwind-processed tree, so a CSS class here
 * wouldn't resolve. Picked to stay visually distinct from both each other
 * and the app's severity palette (crimson/amber/sky).
 */
export const BOOKING_TYPE_MARKER_COLOR: Record<BookingType, string> = {
  flight: "#4f46e5", // indigo-600
  train: "#ca8a04", // yellow-600
  lodging: "#9333ea", // purple-600
  activity: "#059669", // emerald-600
  restaurant: "#0d9488", // teal-600
  transport: "#475569", // slate-600
};

/** Matches components/violations/severity-style.ts's palette, as hex. */
export const SEVERITY_MARKER_COLOR: Record<ViolationSeverity, string> = {
  blocking: "#9e0036", // matches --destructive
  warning: "#f59e0b", // amber-500
  info: "#0ea5e9", // sky-500
};

/** One-letter marker label per booking type — color is never the only signal. */
export const BOOKING_TYPE_MARKER_LABEL: Record<BookingType, string> = {
  flight: "F",
  train: "N",
  lodging: "L",
  activity: "A",
  restaurant: "R",
  transport: "T",
};

/**
 * A marker is colored by its worst violation severity when it has one,
 * otherwise by its booking type — the type letter is always shown either way.
 */
export function markerColorForBooking(
  type: BookingType,
  severity: ViolationSeverity | undefined,
): string {
  return severity
    ? SEVERITY_MARKER_COLOR[severity]
    : BOOKING_TYPE_MARKER_COLOR[type];
}
