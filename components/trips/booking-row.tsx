import { cn } from "@/lib/utils";
import { formatTime, fromLocal } from "@/lib/time";
import { formatZoneLabel, type BookingSpanPosition } from "@/lib/bookings";
import {
  BOOKING_STATUS_LABEL,
  type BookingView,
  type ViolationSeverity,
} from "@/lib/api/http/adapters/booking";
import { Badge } from "@/components/ui/badge";
import { SEVERITY_STYLES } from "@/components/violations/severity-style";
import { BookingTypeIcon } from "@/components/trips/booking-type-icon";

const SPAN_LABEL: Record<Exclude<BookingSpanPosition, "single">, string> = {
  start: "Starts today",
  continuation: "Continues",
  end: "Ends today",
};

export function BookingRow({
  booking,
  severity,
  position = "single",
  onClick,
}: {
  booking: BookingView;
  /** Highest-severity violation whose relatedBookingIds includes this booking, if any. */
  severity?: ViolationSeverity | undefined;
  /** Where this day falls within a multi-day booking's span — see lib/bookings.bookingDayKeys. */
  position?: BookingSpanPosition;
  /** Opens the booking detail sheet (Tickets, etc.) when set. */
  onClick?: ((booking: BookingView) => void) | undefined;
}) {
  const start = fromLocal({
    local: booking.startLocal,
    ianaZone: booking.ianaZone,
  });
  const end = booking.endLocal
    ? fromLocal({
        local: booking.endLocal,
        ianaZone: booking.endIanaZone ?? booking.ianaZone,
      })
    : undefined;
  const crossesZone =
    booking.endIanaZone !== null && booking.endIanaZone !== booking.ianaZone;

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      data-booking-id={booking.id}
      data-booking-type={booking.type}
      onClick={onClick ? () => onClick(booking) : undefined}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onClick(booking);
              }
            }
          : undefined
      }
      className={cn(
        "flex items-start gap-3 border-l-4 border-l-transparent px-3 py-2",
        severity && SEVERITY_STYLES[severity].borderClassName,
        position === "continuation" && "opacity-60",
        onClick && "cursor-pointer transition-colors hover:bg-muted/50",
      )}
    >
      <BookingTypeIcon
        type={booking.type}
        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
      />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-medium">
          {booking.title}
          {position !== "single" && (
            <span className="rounded-full bg-muted px-1.5 py-0.5 align-middle text-[10px] font-medium text-muted-foreground">
              {SPAN_LABEL[position]}
            </span>
          )}
          {booking.status !== "confirmed" && (
            <Badge variant="outline">
              {BOOKING_STATUS_LABEL[booking.status]}
            </Badge>
          )}
          {booking.needsVerification && (
            <Badge
              variant="outline"
              className="border-amber-500 text-amber-700 dark:text-amber-400"
            >
              To verify
            </Badge>
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          {position === "continuation" ? (
            "All day"
          ) : position === "end" && end ? (
            <>Until {formatTime(end)}</>
          ) : (
            <>
              {formatTime(start)}
              {crossesZone && ` (${formatZoneLabel(booking.ianaZone)})`}
              {end && position === "single" && (
                <>
                  {" – "}
                  {formatTime(end)}
                  {crossesZone &&
                    ` (${formatZoneLabel(booking.endIanaZone ?? booking.ianaZone)})`}
                </>
              )}
            </>
          )}
        </p>
      </div>
      <div className="text-right text-xs text-muted-foreground">
        {booking.confirmationNumber && (
          <p className="font-mono">{booking.confirmationNumber}</p>
        )}
      </div>
    </div>
  );
}
