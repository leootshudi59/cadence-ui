import type { components } from "@/lib/api/generated/schema";
import {
  emptyLeg,
  emptyLocation,
  type BookingFormValues,
  type FlightLegValues,
  type LocationValues,
} from "@/lib/schemas/booking-form";
import type { BookingType, BookingView, FlightLegView } from "./booking";

// Form values -> the API's request bodies. The inverse direction of booking.ts.

type Schemas = components["schemas"];
export type CreateBookingBody = Schemas["CreateBookingDto"];
export type UpdateBookingBody = Schemas["UpdateBookingDto"];
type Details = CreateBookingBody["details"];
type FlightDetailsInput = Extract<Details, { type: "flight" }>;
type FlightLegInput = FlightDetailsInput["segments"][number];
type LocationInput = NonNullable<
  CreateBookingBody["schedule"]
>["start"]["location"];

function locationBody(location: LocationValues): LocationInput {
  return location.kind === "iata"
    ? { source: "iata", iataCode: location.iataCode.trim().toUpperCase() }
    : {
        source: "coordinates",
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
      };
}

function scheduleBody(
  values: BookingFormValues,
): NonNullable<CreateBookingBody["schedule"]> {
  const start = locationBody(values.start);
  return {
    start: { local: values.startLocal, location: start },
    ...(values.endLocal === ""
      ? {}
      : {
          end: {
            local: values.endLocal,
            location: values.endSameLocation ? start : locationBody(values.end),
          },
        }),
  };
}

/** The five non-flight members of the details union carry only their type. */
function nonFlightDetails(type: Exclude<BookingType, "flight">): Details {
  switch (type) {
    case "train":
      return { type: "train" };
    case "lodging":
      return { type: "lodging" };
    case "activity":
      return { type: "activity" };
    case "restaurant":
      return { type: "restaurant" };
    case "transport":
      return { type: "transport" };
  }
}

/** A leg as the form edits it, merged over what the booking already has. */
function legBody(
  leg: FlightLegValues,
  travelerIds: readonly string[],
  original: FlightLegView | undefined,
): FlightLegInput {
  // Keep, for a traveler who stays on the leg, the seat, baggage and check-in
  // already recorded (the form does not show them, and PATCH REPLACES the legs).
  const previous = new Map(
    (original?.travelers ?? []).flatMap((traveler) =>
      traveler.travelerId === null ? [] : [[traveler.travelerId, traveler]],
    ),
  );

  return {
    airlineName: leg.airlineName,
    carrierCode: leg.carrierCode,
    flightNumber: leg.flightNumber,
    ...(original?.operatingCarrierName
      ? { operatingCarrierName: original.operatingCarrierName }
      : {}),
    ...(original?.operatingCarrierCode
      ? { operatingCarrierCode: original.operatingCarrierCode }
      : {}),
    ...(original?.aircraftType ? { aircraftType: original.aircraftType } : {}),
    ...(leg.cabinClass !== "" ? { cabinClass: leg.cabinClass } : {}),
    ...(original?.fareType ? { fareType: original.fareType } : {}),
    // `airportName`, `city` and `ianaZone` are the server's own: never sent back.
    departure: {
      iataCode: leg.departureIata,
      local: leg.departureLocal,
      ...(original?.departure.terminal
        ? { terminal: original.departure.terminal }
        : {}),
      ...(original?.departure.gate ? { gate: original.departure.gate } : {}),
    },
    arrival: {
      iataCode: leg.arrivalIata,
      local: leg.arrivalLocal,
      ...(original?.arrival.terminal
        ? { terminal: original.arrival.terminal }
        : {}),
      ...(original?.arrival.gate ? { gate: original.arrival.gate } : {}),
    },
    ...(original?.checkInOpensLocal
      ? { checkInOpensLocal: original.checkInOpensLocal }
      : {}),
    travelers: travelerIds.map((travelerId) => {
      const kept = previous.get(travelerId);
      return {
        travelerId,
        ...(kept?.seat ? { seat: kept.seat } : {}),
        ...(kept?.baggage ? { baggage: kept.baggage } : {}),
        ...(kept?.checkInStatus ? { checkInStatus: kept.checkInStatus } : {}),
      };
    }),
  };
}

function flightDetailsBody(
  values: BookingFormValues,
  original: BookingView["flight"],
): FlightDetailsInput {
  return {
    type: "flight",
    // The confirmation number and the booking reference must match (the API
    // rejects a mismatch), so the form has ONE field and both carry it.
    ...(values.confirmationNumber !== ""
      ? { bookingReference: values.confirmationNumber }
      : {}),
    segments: values.legs.map((leg, index) =>
      legBody(leg, values.travelerIds, original?.segments[index]),
    ),
  };
}

export function toCreateBookingBody(
  values: BookingFormValues,
): CreateBookingBody {
  const confirmation =
    values.confirmationNumber === ""
      ? {}
      : { confirmationNumber: values.confirmationNumber };

  if (values.type === "flight") {
    return {
      title: values.title,
      ...confirmation,
      details: flightDetailsBody(values, null),
    };
  }
  return {
    title: values.title,
    ...confirmation,
    details: nonFlightDetails(values.type),
    schedule: scheduleBody(values),
  };
}

/**
 * Only what the form changed. A flight sends its whole (merged) details,
 * because they replace the stored ones and the schedule is derived from them;
 * a non-flight NEVER sends `details` (the API would then clear its traveler
 * assignments) and sends `schedule` only when the user chose to change it.
 */
export function toUpdateBookingBody(
  values: BookingFormValues,
  original: BookingView,
): UpdateBookingBody {
  const body: UpdateBookingBody = {};
  if (values.title !== original.title) body.title = values.title;

  const confirmation = values.confirmationNumber || null;
  if (confirmation !== original.confirmationNumber) {
    body.confirmationNumber = confirmation;
  }

  if (original.type === "flight") {
    body.details = flightDetailsBody(values, original.flight);
  } else if (values.changeSchedule) {
    body.schedule = scheduleBody(values);
  }
  return body;
}

// --- form defaults -----------------------------------------------------------

/** A new booking: a flight (most trips start with one), everyone on the trip assigned. */
export function newBookingFormValues(
  participantIds: readonly string[],
): BookingFormValues {
  return {
    type: "flight",
    title: "",
    confirmationNumber: "",
    travelerIds: [...participantIds],
    changeSchedule: true,
    startLocal: "",
    start: emptyLocation(),
    endLocal: "",
    endSameLocation: true,
    end: emptyLocation(),
    legs: [emptyLeg()],
  };
}

/** What <input type="datetime-local"> can show: minutes, no seconds. */
const toInputLocal = (local: string): string => local.slice(0, 16);

/**
 * An existing booking as the form edits it. A flight's legs come back whole
 * (IATA + local time per end). A NON-flight's location is NOT returned by the
 * API (only a place id), so its schedule starts as "unchanged": the current
 * times are prefilled for convenience, but the location has to be entered
 * again if the user decides to change the schedule.
 */
export function bookingToFormValues(
  booking: BookingView,
  travelerIds: readonly string[],
): BookingFormValues {
  return {
    type: booking.type,
    title: booking.title,
    confirmationNumber: booking.confirmationNumber ?? "",
    travelerIds: [...travelerIds],
    changeSchedule: booking.type === "flight",
    startLocal: toInputLocal(booking.startLocal),
    start: emptyLocation(),
    endLocal: booking.endLocal === null ? "" : toInputLocal(booking.endLocal),
    endSameLocation: true,
    end: emptyLocation(),
    legs: booking.flight
      ? booking.flight.segments.map((leg) => ({
          airlineName: leg.airlineName,
          carrierCode: leg.carrierCode,
          flightNumber: leg.flightNumber,
          departureIata: leg.departure.iataCode,
          departureLocal: toInputLocal(leg.departure.local),
          arrivalIata: leg.arrival.iataCode,
          arrivalLocal: toInputLocal(leg.arrival.local),
          cabinClass: leg.cabinClass ?? "",
        }))
      : [emptyLeg()],
  };
}

/** The travelers already on a flight: the ones named in its legs. */
export function flightTravelerIds(booking: BookingView): string[] {
  const ids = new Set<string>();
  for (const leg of booking.flight?.segments ?? []) {
    for (const traveler of leg.travelers) {
      if (traveler.travelerId !== null) ids.add(traveler.travelerId);
    }
  }
  return [...ids];
}
