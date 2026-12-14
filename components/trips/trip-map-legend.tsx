import type {
  BookingType,
  ViolationSeverity,
} from "@/lib/api/http/adapters/booking";
import { bookingTypeLabel } from "@/lib/bookings";
import {
  BOOKING_TYPE_MARKER_COLOR,
  BOOKING_TYPE_MARKER_LABEL,
  SEVERITY_MARKER_COLOR,
} from "@/lib/booking-map-style";
import { SEVERITY_STYLES } from "@/components/violations/severity-style";

const ALL_TYPES: BookingType[] = [
  "flight",
  "lodging",
  "activity",
  "restaurant",
  "transport",
];

function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <span
      aria-hidden
      className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
      style={{ backgroundColor: color }}
    >
      {label}
    </span>
  );
}

/**
 * Explains the map's marker colors — never rely on color alone (~8% of men
 * have red/green color vision deficiency), so every swatch also carries the
 * same letter shown on its marker.
 */
export function TripMapLegend({
  severitiesPresent,
}: {
  severitiesPresent: ViolationSeverity[];
}) {
  return (
    <div className="flex flex-col gap-2 text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        {ALL_TYPES.map((type) => (
          <span key={type} className="flex items-center gap-1.5">
            <Swatch
              color={BOOKING_TYPE_MARKER_COLOR[type]}
              label={BOOKING_TYPE_MARKER_LABEL[type]}
            />
            {bookingTypeLabel(type)}
          </span>
        ))}
      </div>
      {severitiesPresent.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="text-muted-foreground/70">
            Colored by worst violation when a booking has one:
          </span>
          {severitiesPresent.map((severity) => (
            <span key={severity} className="flex items-center gap-1.5">
              <Swatch color={SEVERITY_MARKER_COLOR[severity]} label="!" />
              {SEVERITY_STYLES[severity].label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
