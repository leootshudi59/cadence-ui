import { Duration } from "luxon";
import { durationBetween, fromLocal } from "@/lib/time";
import type {
  FlightAirportEndpoint,
  FlightDetails,
  FlightSegment,
  FlightTravelerCheckInStatus,
  Person,
} from "@/lib/api/types";

export const CHECK_IN_STATUS_LABEL: Record<
  FlightTravelerCheckInStatus,
  string
> = {
  "not-checked-in": "Not checked in",
  "checked-in": "Checked in",
};

// Every text field below is explicitly "", never omitted/undefined — an
// <Input> bound to an RHF field that starts undefined renders uncontrolled,
// then flips to controlled the moment a value is typed or auto-filled,
// which React (and Base UI's FieldControl) warns about. Optional here means
// "the user never has to fill it in", not "the form field starts absent".
function emptyAirportEndpoint(): FlightAirportEndpoint {
  return {
    iataCode: "",
    airportName: "",
    city: "",
    local: "",
    ianaZone: "",
    terminal: "",
    gate: "",
  };
}

/** One row per trip traveler — see FlightTravelerDetails' doc comment on why a full Person is embedded, not just an id. */
export function emptyFlightSegment(tripTravelers: Person[]): FlightSegment {
  return {
    airlineName: "",
    carrierCode: "",
    flightNumber: "",
    operatingCarrierName: "",
    operatingCarrierCode: "",
    aircraftType: "",
    cabinClass: "",
    fareType: "",
    departure: emptyAirportEndpoint(),
    arrival: emptyAirportEndpoint(),
    checkInOpensLocal: "",
    travelers: tripTravelers.map((traveler) => ({
      traveler,
      seat: "",
      baggage: { cabin: "", checked: "" },
    })),
  };
}

export function emptyFlightDetails(tripTravelers: Person[]): FlightDetails {
  return {
    type: "flight",
    bookingReference: "",
    segments: [emptyFlightSegment(tripTravelers)],
  };
}

/**
 * The overall booking's schedule (startLocal/ianaZone/endLocal/endIanaZone),
 * derived from the flight's first departure and last arrival — this is
 * never entered independently in the form, so it can't drift from the
 * segments it's derived from. Null when the first/last segment's own
 * local/zone aren't filled in yet (e.g. a brand-new, still-empty segment).
 */
export function scheduleFromFlightDetails(details: FlightDetails): {
  startLocal: string;
  ianaZone: string;
  endLocal: string;
  endIanaZone: string;
} | null {
  const first = details.segments[0];
  const last = details.segments[details.segments.length - 1];
  if (!first?.departure.local || !first.departure.ianaZone) {
    return null;
  }
  if (!last?.arrival.local || !last.arrival.ianaZone) {
    return null;
  }
  return {
    startLocal: first.departure.local,
    ianaZone: first.departure.ianaZone,
    endLocal: last.arrival.local,
    endIanaZone: last.arrival.ianaZone,
  };
}

/**
 * Layover between two consecutive legs, computed from the first leg's
 * arrival and the second leg's departure — each already carrying its own
 * IANA zone, so this never assumes the two happen in the same place. Null
 * when either side's local time/zone isn't filled in yet, not a crash.
 */
export function layoverBetweenSegments(
  arrivingSegment: FlightSegment,
  departingSegment: FlightSegment,
): Duration | null {
  const { arrival } = arrivingSegment;
  const { departure } = departingSegment;
  if (
    !arrival.local ||
    !arrival.ianaZone ||
    !departure.local ||
    !departure.ianaZone
  ) {
    return null;
  }
  return durationBetween(
    fromLocal({ local: arrival.local, ianaZone: arrival.ianaZone }),
    fromLocal({ local: departure.local, ianaZone: departure.ianaZone }),
  );
}
