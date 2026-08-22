import type { Booking, Person, Violation } from "@/lib/api/types";
import type { BookingSpanPosition } from "@/lib/bookings";
import { ViolationItem } from "@/components/violations/violation-item";
import { worstSeverity } from "@/components/violations/severity-style";
import { BookingRow } from "./booking-row";

export function DaySection({
  title,
  bookings,
  violations,
  travelersById,
  onBookingClick,
}: {
  /** A formatted calendar date for a day section, or a label like "Unscheduled". */
  title: string;
  bookings: { booking: Booking; position: BookingSpanPosition }[];
  /** Violations whose relatedBookingIds touch at least one of this section's bookings. */
  violations: Violation[];
  travelersById: Map<string, Person>;
  /** Opens the booking detail sheet when set. */
  onBookingClick?: ((booking: Booking) => void) | undefined;
}) {
  return (
    <div className="flex flex-col gap-2">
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
                (id) => travelersById.get(id)?.name ?? id,
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
