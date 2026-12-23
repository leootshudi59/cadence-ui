import type {
  BookingType,
  BookingView,
  Coordinates,
} from "@/lib/api/http/adapters/booking";

/** One place to plot: an end of a booking that has real coordinates. */
export interface MapPoint {
  /** Unique per marker. */
  key: string;
  bookingId: string;
  type: BookingType;
  title: string;
  lat: number;
  lng: number;
  /** Which end of the booking this is; "both" when start and end are the same point. */
  role: "start" | "end" | "both";
}

const samePoint = (a: Coordinates, b: Coordinates): boolean =>
  Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lng - b.lng) < 1e-6;

/**
 * Every booking END the API gave coordinates for, as markers; and the
 * bookings with NO coordinates at all, which the page lists under the map
 * instead of dropping them. A hotel whose check-in and check-out are the same
 * point is one marker, not two stacked ones. Nothing is invented: a missing
 * end is simply not plotted.
 */
export function mapPointsFor(bookings: readonly BookingView[]): {
  points: MapPoint[];
  unmapped: BookingView[];
} {
  const points: MapPoint[] = [];
  const unmapped: BookingView[] = [];

  for (const booking of bookings) {
    const { startCoordinates: start, endCoordinates: end } = booking;
    const base = {
      bookingId: booking.id,
      type: booking.type,
      title: booking.title,
    };
    if (start === null && end === null) {
      unmapped.push(booking);
    } else if (start !== null && end !== null && samePoint(start, end)) {
      points.push({
        ...base,
        key: `${booking.id}:both`,
        ...start,
        role: "both",
      });
    } else {
      if (start !== null) {
        points.push({
          ...base,
          key: `${booking.id}:start`,
          ...start,
          role: "start",
        });
      }
      if (end !== null) {
        points.push({ ...base, key: `${booking.id}:end`, ...end, role: "end" });
      }
    }
  }
  return { points, unmapped };
}
