"use client";

import { CalendarDayCell } from "@/components/calendar/calendar-day-cell";
import { worstSeverity } from "@/components/violations/severity-style";
import type { ViolationView } from "@/lib/api/http/adapters/booking";
import { dateKey, formatMonth, type Instant } from "@/lib/time";

const WEEKDAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

// Monday-start, same explicit-offset approach as app/calendar/page.tsx's
// startOfGrid — deterministic regardless of viewer locale.
function startOfGrid(day: Instant): Instant {
  return day.minus({ days: (day.weekday + 6) % 7 });
}

function endOfGrid(day: Instant): Instant {
  return day.plus({ days: 6 - ((day.weekday + 6) % 7) });
}

/**
 * A compact month view scoped to one trip (trip detail page only) — unlike
 * /calendar's page-wide grid, this never fetches or computes day assignment
 * itself. `days` and `violationsByPlace` come straight from
 * lib/trip-day-grouping.buildTripDayGrouping, the exact same bucketing the
 * timeline below renders from, so a violation's severity dot here can never
 * disagree with which day section it actually appears in.
 */
export function TripMiniCalendar({
  days,
  bookingDayKeys,
  violationsByPlace,
  onDayClick,
}: {
  days: Instant[];
  /** dateKeys touched by at least one booking's span. */
  bookingDayKeys: Set<string>;
  violationsByPlace: ReadonlyMap<string, readonly ViolationView[]>;
  onDayClick: (dayKey: string) => void;
}) {
  if (days.length === 0) {
    return null;
  }

  const firstDay = days[0]!;
  const lastDay = days[days.length - 1]!;
  const gridStart = startOfGrid(firstDay);
  const gridEnd = endOfGrid(lastDay);

  const gridDays: Instant[] = [];
  for (
    let cursor = gridStart;
    cursor.toMillis() <= gridEnd.toMillis();
    cursor = cursor.plus({ days: 1 })
  ) {
    gridDays.push(cursor);
  }

  const tripDayKeys = new Set(days.map((day) => dateKey(day)));
  const monthLabel =
    firstDay.month === lastDay.month && firstDay.year === lastDay.year
      ? formatMonth(firstDay)
      : `${formatMonth(firstDay)} – ${formatMonth(lastDay)}`;

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold text-muted-foreground">
        {monthLabel}
      </h2>
      {/*
        w-full up to max-w-sm: on a narrow (mobile) viewport this fills the
        available width, its 7 flexing columns growing with it; on a wider
        one it caps out and centers via mx-auto instead of stretching
        further. Previously a bare `w-72` (288px) fixed-width box sat flush
        against the left edge — a fixed-width child doesn't stretch inside a
        flex-col's default `align-items: stretch` (only an auto-width child
        does), so it rendered at 288px, unstretched and unstyled for
        centering, no matter the viewport.
      */}
      <div className="mx-auto w-full max-w-sm overflow-hidden rounded-lg border-t border-l border-border">
        <div className="grid grid-cols-7 bg-muted/40">
          {WEEKDAY_LABELS.map((label, index) => (
            <div
              key={index}
              className="border-r border-b border-border px-1 py-0.5 text-center text-[10px] font-medium text-muted-foreground"
            >
              {label}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {gridDays.map((day) => {
            const key = dateKey(day);
            const isTripDay = tripDayKeys.has(key);
            const violations = violationsByPlace.get(key) ?? [];
            return (
              <CalendarDayCell
                key={key}
                dayKey={key}
                dayNumber={day.day}
                isCurrentMonth={isTripDay}
                hasBookings={bookingDayKeys.has(key)}
                severity={worstSeverity(violations)}
                onClick={isTripDay ? () => onDayClick(key) : undefined}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
