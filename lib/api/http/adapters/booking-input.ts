import type { components } from "@/lib/api/generated/schema";
import {
  emptyLeg,
  emptyLocation,
  type BookingFormValues,
  type FlightLegValues,
  type LocationValues,
} from "@/lib/schemas/booking-form";
import type { ApiErrorCode } from "../error-messages";
import type {
  BookingTravelerDto,
  BookingType,
  BookingView,
  FlightLegView,
} from "./booking";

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
  // Every non-flight names its travelers in the SAME request (the API refuses
  // a booking without any, `TRAVELERS_REQUIRED`, and writes the booking and its
  // assignments in one transaction); a flight's are in its legs.
  return {
    title: values.title,
    ...confirmation,
    details: nonFlightDetails(values.type),
    schedule: scheduleBody(values),
    travelers: values.travelerIds.map((travelerId) => ({ travelerId })),
  };
}

const sameSet = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id) => b.includes(id));

/** A leg as the form shows it, for telling whether the user touched it. */
const legKey = (leg: FlightLegValues): string =>
  JSON.stringify([
    leg.airlineName,
    leg.carrierCode,
    leg.flightNumber,
    leg.departureIata,
    leg.departureLocal,
    leg.arrivalIata,
    leg.arrivalLocal,
    leg.cabinClass,
  ]);

/**
 * Only what the user changed, so an edit never rewrites (or, for travelers,
 * re-assigns) what it did not touch:
 *
 * - title and confirmation number: when different;
 * - a non-flight: `schedule` only when the user chose to change it, and
 *   `travelers` ONLY when the chosen set differs from the current
 *   assignments (a traveler who stays keeps their seat and ticket number);
 *   `details` is never sent;
 * - a flight: its travelers and times live in its legs, which REPLACE the
 *   stored ones, so `details` is sent only when a leg, the travelers or the
 *   confirmation number changed (merged with what the form does not show:
 *   seat, baggage, check-in, terminal, gate, codeshare, fare).
 */
export function toUpdateBookingBody(
  values: BookingFormValues,
  original: BookingView,
  assignments: readonly BookingTravelerDto[],
): UpdateBookingBody {
  const body: UpdateBookingBody = {};
  if (values.title !== original.title) body.title = values.title;

  const confirmation = values.confirmationNumber || null;
  const confirmationChanged = confirmation !== original.confirmationNumber;
  if (confirmationChanged) body.confirmationNumber = confirmation;

  if (original.type === "flight") {
    const initial = bookingToFormValues(original, flightTravelerIds(original));
    const legsChanged =
      values.legs.length !== initial.legs.length ||
      values.legs.some((leg, i) => legKey(leg) !== legKey(initial.legs[i]!));
    if (
      legsChanged ||
      confirmationChanged ||
      !sameSet(values.travelerIds, initial.travelerIds)
    ) {
      body.details = flightDetailsBody(values, original.flight);
    }
  } else {
    if (values.changeSchedule) body.schedule = scheduleBody(values);
    if (
      !sameSet(
        values.travelerIds,
        assignments.map((assignment) => assignment.travelerId),
      )
    ) {
      const current = new Map(
        assignments.map((assignment) => [assignment.travelerId, assignment]),
      );
      body.travelers = values.travelerIds.map((travelerId) => {
        const kept = current.get(travelerId);
        return {
          travelerId,
          ...(kept?.seat ? { seat: kept.seat } : {}),
          ...(kept?.ticketNumber ? { ticketNumber: kept.ticketNumber } : {}),
        };
      });
    }
  }
  return body;
}

// --- API error `field` -> form input -----------------------------------------

/** A react-hook-form input name of the booking form that an API error can land on. */
export type BookingFieldName =
  | "title"
  | "confirmationNumber"
  | "travelerIds"
  | "startLocal"
  | "endLocal"
  | "start.iataCode"
  | "start.latitude"
  | "end.iataCode"
  | "end.latitude"
  | `legs.${number}.${
      | "airlineName"
      | "carrierCode"
      | "flightNumber"
      | "cabinClass"
      | "departureIata"
      | "departureLocal"
      | "arrivalIata"
      | "arrivalLocal"}`;

const LEG_FIELD: Readonly<Record<string, string>> = {
  airlineName: "airlineName",
  carrierCode: "carrierCode",
  flightNumber: "flightNumber",
  cabinClass: "cabinClass",
};

/**
 * The form input an API `field` path belongs to, or null when the form has no
 * such input (the message then goes to the top of the form). The path is the
 * API's structured pointer into the request body (`schedule.start.location.
 * iataCode`, `details.segments[1].arrival.local`, `travelers[0].travelerId`),
 * never its text. `values` tells where an "end" location error lands when the
 * end is the same place as the start.
 */
export function bookingFieldFor(
  path: string | undefined,
  code: ApiErrorCode | undefined,
  values: Pick<BookingFormValues, "start" | "end" | "endSameLocation">,
): BookingFieldName | null {
  if (path === undefined) return null;
  if (path === "title") return "title";
  if (path === "confirmationNumber" || path === "details.bookingReference") {
    return "confirmationNumber";
  }
  if (
    path === "travelers" ||
    path.startsWith("travelers[") ||
    /^details\.segments\[\d+\]\.travelers/.test(path) ||
    // a flight with no traveler on any leg names the legs as a whole
    (code === "TRAVELERS_REQUIRED" && path === "details.segments")
  ) {
    return "travelerIds";
  }

  const schedule =
    /^schedule\.(start|end)\.(local|location)(?:\.(iataCode))?$/.exec(path);
  if (schedule) {
    const [, which, part, iata] = schedule;
    if (part === "local") return which === "start" ? "startLocal" : "endLocal";
    // An END location that is "the same place as the start" is the start's own
    // input; otherwise `iataCode` names an airport code and a bare `location`
    // the coordinates (their pair is shown on the latitude input).
    const target = which === "end" && !values.endSameLocation ? "end" : "start";
    return iata !== undefined || values[target].kind === "iata"
      ? `${target}.iataCode`
      : `${target}.latitude`;
  }
  if (path === "schedule") return "startLocal";

  const leg = /^details\.segments\[(\d+)\]\.(.+)$/.exec(path);
  if (leg) {
    const index = Number(leg[1]);
    const rest = leg[2]!;
    if (rest === "departure.iataCode") return `legs.${index}.departureIata`;
    if (rest === "arrival.iataCode") return `legs.${index}.arrivalIata`;
    if (rest === "departure.local") return `legs.${index}.departureLocal`;
    if (rest === "arrival.local") return `legs.${index}.arrivalLocal`;
    const direct = LEG_FIELD[rest];
    if (direct) return `legs.${index}.${direct}` as BookingFieldName;
  }
  return null;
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
