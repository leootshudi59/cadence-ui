const PANELS = ["Calendar", "Map", "Timeline", "Alerts"] as const;

/**
 * What a REAL trip shows where the mock trips showed the mini calendar, the
 * map, the day-by-day timeline and the violations: an explicit empty state,
 * never mock data. Bookings and the alerts computed from them arrive with the
 * bookings (F2b).
 */
export function TripBookingsPlaceholder() {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      data-trip-section="bookings-placeholder"
    >
      {PANELS.map((panel) => (
        <div key={panel} className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-muted-foreground">
            {panel}
          </h2>
          <p className="rounded-lg px-3 py-6 text-sm text-muted-foreground italic ring-1 ring-border">
            Bookings come next.
          </p>
        </div>
      ))}
    </div>
  );
}
