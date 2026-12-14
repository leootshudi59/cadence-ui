import { Plane } from "lucide-react";
import { formatZoneLabel } from "@/lib/bookings";
import { CHECK_IN_STATUS_LABEL, layoverBetweenLegs } from "@/lib/flight-view";
import { formatDateTime, formatDuration, fromLocal } from "@/lib/time";
import { UNKNOWN_TRAVELER_NAME } from "@/lib/api/http/adapters/trip";
import type {
  FlightDetailsView,
  FlightEndpointView,
  FlightLegView,
} from "@/lib/api/http/adapters/booking";

/**
 * Missing optional fields (gate, seat, terminal, ...) always render as this
 * visible gap — never blank space, never a bare dash — so a partial
 * extraction reads as "not known yet", not as a rendering bug.
 */
function Gap({ children }: { children: string }) {
  return <span className="italic text-muted-foreground">{children}</span>;
}

function EndpointBlock({
  endpoint,
  label,
}: {
  endpoint: FlightEndpointView;
  label: string;
}) {
  // Every time below is shown in THIS airport's own zone — an Instant
  // already carries it, and formatDateTime never re-resolves against the
  // viewer's browser zone. That's what keeps a Tokyo arrival reading 14:30
  // Tokyo time no matter where the viewer is.
  const instant =
    endpoint.local && endpoint.ianaZone
      ? fromLocal({ local: endpoint.local, ianaZone: endpoint.ianaZone })
      : null;

  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-semibold text-muted-foreground uppercase">
        {label}
      </p>
      <p className="text-sm font-medium">
        {endpoint.airportName || <Gap>Airport not recorded</Gap>}
        {endpoint.iataCode && ` (${endpoint.iataCode})`}
      </p>
      <p className="text-xs text-muted-foreground">
        {endpoint.city || <Gap>City not recorded</Gap>}
      </p>
      <p className="text-sm">
        {instant ? (
          <>
            {formatDateTime(instant)}{" "}
            <span className="text-xs text-muted-foreground">
              ({formatZoneLabel(endpoint.ianaZone)})
            </span>
          </>
        ) : (
          <Gap>Time not recorded</Gap>
        )}
      </p>
      <p className="text-xs text-muted-foreground">
        Terminal {endpoint.terminal || <Gap>not assigned yet</Gap>} · Gate{" "}
        {endpoint.gate || <Gap>not assigned yet</Gap>}
      </p>
    </div>
  );
}

function SegmentCard({
  segment,
  index,
  travelerNames,
}: {
  segment: FlightLegView;
  index: number;
  travelerNames: ReadonlyMap<string, string>;
}) {
  const checkInInstant =
    segment.checkInOpensLocal && segment.departure.ianaZone
      ? fromLocal({
          local: segment.checkInOpensLocal,
          ianaZone: segment.departure.ianaZone,
        })
      : null;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h4 className="flex items-center gap-1.5 text-sm font-semibold">
          <Plane className="size-3.5 shrink-0 text-muted-foreground" />
          Leg {index + 1} ·{" "}
          {segment.airlineName || <Gap>Airline not recorded</Gap>}{" "}
          {segment.carrierCode}
          {segment.flightNumber}
        </h4>
        {(segment.operatingCarrierName || segment.operatingCarrierCode) && (
          <span className="text-xs text-muted-foreground">
            Operated by{" "}
            {segment.operatingCarrierName || segment.operatingCarrierCode}
            {segment.operatingCarrierName && segment.operatingCarrierCode
              ? ` (${segment.operatingCarrierCode})`
              : ""}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <EndpointBlock endpoint={segment.departure} label="Departure" />
        <EndpointBlock endpoint={segment.arrival} label="Arrival" />
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>Cabin: {segment.cabinClass || <Gap>not recorded</Gap>}</span>
        <span>Fare: {segment.fareType || <Gap>not recorded</Gap>}</span>
        <span>Aircraft: {segment.aircraftType || <Gap>not recorded</Gap>}</span>
        <span>
          Check-in opens:{" "}
          {checkInInstant ? (
            `${formatDateTime(checkInInstant)} (${formatZoneLabel(segment.departure.ianaZone)})`
          ) : (
            <Gap>not recorded</Gap>
          )}
        </span>
      </div>

      {segment.travelers.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <h5 className="text-xs font-semibold text-muted-foreground uppercase">
            Seats &amp; baggage
          </h5>
          <div className="flex flex-col divide-y divide-border rounded-lg ring-1 ring-border">
            {segment.travelers.map((travelerDetails, travelerIndex) => (
              <div
                key={travelerDetails.travelerId ?? travelerIndex}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-sm"
              >
                <span className="min-w-24 font-medium">
                  {travelerDetails.travelerId === null ? (
                    <Gap>Unassigned</Gap>
                  ) : (
                    (travelerNames.get(travelerDetails.travelerId) ??
                    UNKNOWN_TRAVELER_NAME)
                  )}
                </span>
                <span className="text-xs text-muted-foreground">
                  Seat: {travelerDetails.seat || <Gap>not assigned yet</Gap>}
                </span>
                <span className="text-xs text-muted-foreground">
                  Cabin bag:{" "}
                  {travelerDetails.baggage?.cabin || <Gap>not recorded</Gap>}
                </span>
                <span className="text-xs text-muted-foreground">
                  Checked bag:{" "}
                  {travelerDetails.baggage?.checked || <Gap>not recorded</Gap>}
                </span>
                <span className="text-xs text-muted-foreground">
                  {travelerDetails.checkInStatus ? (
                    CHECK_IN_STATUS_LABEL[travelerDetails.checkInStatus]
                  ) : (
                    <Gap>Check-in not recorded</Gap>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function LayoverRow({
  arrivingSegment,
  departingSegment,
}: {
  arrivingSegment: FlightLegView;
  departingSegment: FlightLegView;
}) {
  const layover = layoverBetweenLegs(arrivingSegment, departingSegment);
  const place =
    arrivingSegment.arrival.city ||
    arrivingSegment.arrival.iataCode ||
    "this stop";
  return (
    <p
      className="rounded-lg bg-muted px-3 py-1.5 text-center text-xs text-muted-foreground"
      data-layover
    >
      Layover in {place}:{" "}
      <span className="font-medium text-foreground">
        {formatDuration(layover)}
      </span>
    </p>
  );
}

/** Renders a flight booking's FlightDetails — one card per leg, a layover row between legs, per-traveler seats/baggage inside each. */
export function FlightDetailView({
  details,
  travelerNames,
}: {
  details: FlightDetailsView;
  /** Traveler id -> name, for the ones the account can read. */
  travelerNames: ReadonlyMap<string, string>;
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">
        Booking reference:{" "}
        {details.bookingReference ? (
          <span className="font-mono text-foreground">
            {details.bookingReference}
          </span>
        ) : (
          <Gap>not recorded</Gap>
        )}
      </p>

      {details.segments.map((segment, index) => {
        const previous = index > 0 ? details.segments[index - 1] : undefined;
        return (
          <div key={index} className="flex flex-col gap-3">
            {previous && (
              <LayoverRow
                arrivingSegment={previous}
                departingSegment={segment}
              />
            )}
            <SegmentCard
              segment={segment}
              index={index}
              travelerNames={travelerNames}
            />
          </div>
        );
      })}
    </div>
  );
}
