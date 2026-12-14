import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ViolationSeverity } from "@/lib/api/http/adapters/booking";
import { SEVERITY_STYLES } from "@/components/violations/severity-style";

const MAX_CHIPS = 3;

/** A trip as a calendar chip: its name and its worst alert (none while unknown). */
export interface CalendarChipTrip {
  id: string;
  title: string;
  severity?: ViolationSeverity | undefined;
}

interface BaseProps {
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday?: boolean;
}

interface TripsCellProps extends BaseProps {
  /** /calendar's multi-trip month view: a chip per trip touching this day. */
  trips: readonly CalendarChipTrip[];
  hasBookings?: undefined;
}

interface TripDayCellProps extends BaseProps {
  trips?: undefined;
  /** The trip detail mini calendar: a single dot instead of trip chips. */
  hasBookings: boolean;
  severity?: ViolationSeverity | undefined;
  /** Present only for days that belong to the trip — scrolls to that day's section. */
  onClick?: (() => void) | undefined;
  /** "YYYY-MM-DD" of this cell, for tests and tooling. */
  dayKey?: string | undefined;
}

export function CalendarDayCell(props: TripsCellProps | TripDayCellProps) {
  const { dayNumber, isCurrentMonth, isToday = false } = props;

  const dayNumberBadge = (
    <span
      className={cn(
        "self-start rounded-full px-1.5 text-xs",
        isToday && "bg-primary font-medium text-primary-foreground",
      )}
    >
      {dayNumber}
    </span>
  );

  if (props.trips) {
    const shown = props.trips.slice(0, MAX_CHIPS);
    const overflow = props.trips.length - shown.length;

    return (
      <div
        className={cn(
          "flex min-h-24 flex-col gap-1 border-r border-b border-border p-1.5",
          !isCurrentMonth && "bg-muted/30 text-muted-foreground",
        )}
      >
        {dayNumberBadge}
        <div className="flex flex-col gap-1">
          {shown.map((trip) => {
            const severity = trip.severity;
            return (
              <Link
                key={trip.id}
                href={`/trips/${trip.id}`}
                title={trip.title}
                data-severity={severity ?? "none"}
                className={cn(
                  "truncate rounded px-1.5 py-0.5 text-[11px] font-medium",
                  severity
                    ? SEVERITY_STYLES[severity].badgeClassName
                    : "bg-secondary text-secondary-foreground",
                )}
              >
                {trip.title}
              </Link>
            );
          })}
          {overflow > 0 && (
            <span className="px-1.5 text-[11px] text-muted-foreground">
              +{overflow} more
            </span>
          )}
        </div>
      </div>
    );
  }

  const severityStyle = props.severity
    ? SEVERITY_STYLES[props.severity]
    : undefined;

  return (
    <button
      type="button"
      data-day-key={props.dayKey}
      data-severity={props.severity ?? "none"}
      onClick={props.onClick}
      disabled={!props.onClick}
      className={cn(
        "flex aspect-square min-h-11 min-w-11 flex-col items-center gap-1 border-r border-b border-border p-1 text-left transition-colors",
        !isCurrentMonth && "bg-muted/30 text-muted-foreground",
        severityStyle?.badgeClassName,
        props.onClick && "enabled:hover:brightness-95",
      )}
    >
      {dayNumberBadge}
      {props.hasBookings && (
        <span
          className={cn(
            "size-1.5 rounded-full bg-foreground/40",
            severityStyle && "bg-current",
          )}
        />
      )}
    </button>
  );
}
