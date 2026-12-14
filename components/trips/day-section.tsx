import type {
  BookingView,
  ViolationView,
} from "@/lib/api/http/adapters/booking";
import { UNKNOWN_TRAVELER_NAME } from "@/lib/api/http/adapters/trip";
import type { BookingSpanPosition } from "@/lib/bookings";
import { ViolationItem } from "@/components/violations/violation-item";
import { worstSeverity } from "@/components/violations/severity-style";
import { BookingRow } from "./booking-row";

export function DaySection({
  title,
  bookings,
  violations,
  travelerNames,
  onBookingClick,
}: {
  /** A formatted calendar date for a day section, or a label like "Unscheduled". */
  title: string;
  bookings: { booking: BookingView; position: BookingSpanPosition }[];
  /** The violations PLACED in this section (each violation is placed once). */
  violations: readonly ViolationView[];
  /** Traveler id -> name, for the ones the account can read. */
  travelerNames: ReadonlyMap<string, string>;
  /** Opens the booking detail sheet when set. */
  onBookingClick?: ((booking: BookingView) => void) | undefined;
}) {
  return (
    <div className="flex flex-col gap-2" data-day-title={title}>
      <h3 className="text-sm font-semibold text-muted-foreground">{title}</h3>

      {bookings.length === 0 ? (
        <p className="rounded-lg px-3 py-2 text-sm text-muted-foreground italic ring-1 ring-border">
          Nothing booked for this day.
        </p>
      ) : (
        <div className="flex flex-col divide-y divide-border rounded-lg ring-1 ring-border">
          {bookings.map(({ booking, position }) => (
            <BookingRow
              key={booking.id}
              booking={booking}
              position={position}
              onClick={onBookingClick}
              severity={worstSeverity(
                violations.filter((v) =>
                  v.relatedBookingIds.includes(booking.id),
                ),
              )}
            />
          ))}
        </div>
      )}

      {violations.length > 0 && (
        <div className="flex flex-col gap-2 pl-1">
          {violations.map((violation, index) => (
            <ViolationItem
              key={`${violation.ruleId}-${violation.affectedTravelers.join(",")}-${index}`}
              violation={violation}
              travelerNames={violation.affectedTravelers.map(
                (id) => travelerNames.get(id) ?? UNKNOWN_TRAVELER_NAME,
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
