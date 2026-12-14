"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, CalendarOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTripsWorstSeverities } from "@/lib/api/http/bookings";
import { useTripsQuery } from "@/lib/api/http/trips";
import {
  browserZone,
  dateKey,
  formatMonth,
  now,
  type Instant,
} from "@/lib/time";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { CalendarDayCell } from "@/components/calendar/calendar-day-cell";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const GRID_WEEKS = 6;

// Monday-start, computed explicitly rather than via Luxon's locale-sensitive
// startOf("week") — this grid must be deterministic regardless of viewer
// locale, same spirit as never trusting the viewer's timezone.
function startOfGrid(monthStart: Instant): Instant {
  const offset = (monthStart.weekday + 6) % 7;
  return monthStart.minus({ days: offset });
}

export default function CalendarPage() {
  // A personal calendar aggregates trips across many destinations, so there
  // is no single "place" zone to anchor it to. UTC is a deliberate, neutral
  // default for "today" and the initial month — never the viewer's browser
  // zone, which lib/time's now() would silently do if called without a zone.
  const [monthCursor, setMonthCursor] = useState(() =>
    now("utc").startOf("month"),
  );
  const tripsQuery = useTripsQuery();
  const trips = tripsQuery.data ?? [];
  // The worst alert of each trip, for the chips' colour.
  const { severities } = useTripsWorstSeverities(trips.map((trip) => trip.id));
  const severityByTripId = new Map(
    trips.map((trip, index) => [trip.id, severities[index]?.severity] as const),
  );

  // Event zones and the viewer's zone answer different questions: which
  // day a booking falls on belongs to the place it happens, but "today" —
  // the marker highlighting the current day in the grid — belongs to
  // whoever is looking at the screen. So this one date, unlike everything
  // else on this page, resolves in the browser's own zone.
  const today = dateKey(now(browserZone()));
  const gridStart = startOfGrid(monthCursor);
  const days = Array.from({ length: GRID_WEEKS * 7 }, (_, i) =>
    gridStart.plus({ days: i }),
  );

  const gridStartKey = dateKey(gridStart);
  const gridEndKey = dateKey(gridStart.plus({ days: GRID_WEEKS * 7 - 1 }));
  const tripsThisGrid = trips.some(
    (trip) => trip.startDate <= gridEndKey && trip.endDate >= gridStartKey,
  );

  return (
    <div className="flex flex-col gap-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Calendar</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Previous month"
            onClick={() =>
              setMonthCursor((cursor) => cursor.minus({ months: 1 }))
            }
          >
            <ChevronLeft />
          </Button>
          <span className="min-w-32 text-center text-sm font-medium">
            {formatMonth(monthCursor)}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Next month"
            onClick={() =>
              setMonthCursor((cursor) => cursor.plus({ months: 1 }))
            }
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      {tripsQuery.isPending && (
        <div className="grid grid-cols-7 border-t border-l border-border">
          {Array.from({ length: GRID_WEEKS * 7 }, (_, i) => (
            <div
              key={i}
              className="min-h-24 border-r border-b border-border p-1.5"
            >
              <Skeleton className="h-4 w-6" />
            </div>
          ))}
        </div>
      )}

      {tripsQuery.isError && (
        <ErrorState
          message="We could not load your trips. Try again in a moment."
          onRetry={() => void tripsQuery.refetch()}
        />
      )}

      {tripsQuery.isSuccess && trips.length === 0 && (
        <EmptyState
          icon={CalendarOff}
          title="No trips to show"
          description="Trips you create will appear here, across every month they touch."
        />
      )}

      {tripsQuery.isSuccess && trips.length > 0 && (
        <div className="flex flex-col gap-2">
          {!tripsThisGrid && (
            <p className="text-sm text-muted-foreground">
              No trips this month.
            </p>
          )}
          <div>
            <div className="grid grid-cols-7 border-t border-l border-border">
              {WEEKDAY_LABELS.map((label) => (
                <div
                  key={label}
                  className="border-r border-border bg-muted/40 px-2 py-1 text-xs font-medium text-muted-foreground"
                >
                  {label}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 border-l border-border">
              {days.map((day) => {
                const dayKeyValue = dateKey(day);
                const dayTrips = trips.filter(
                  (trip) =>
                    trip.startDate <= dayKeyValue &&
                    trip.endDate >= dayKeyValue,
                );
                return (
                  <CalendarDayCell
                    key={dayKeyValue}
                    dayNumber={day.day}
                    isCurrentMonth={day.month === monthCursor.month}
                    isToday={dayKeyValue === today}
                    trips={dayTrips.map((trip) => ({
                      id: trip.id,
                      title: trip.title,
                      severity: severityByTripId.get(trip.id),
                    }))}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
