import { z } from "zod";
import { BOOKING_TYPES } from "@/lib/api/http/adapters/booking";

// The REAL booking form (create and edit), in the shape the API accepts:
//   - a flight is legs of airline + flight number + departure/arrival AIRPORT
//     CODE + LOCAL time (the server resolves airport, city and zone);
//   - any other type is a title, a start (and optional end) LOCAL time and a
//     LOCATION by airport code or coordinates (that location is what gives
//     the time its zone: the web never asks for a zone and never guesses one).
// Travelers are ALWAYS assigned: at least one (CADENCE.md item 66a), so that
// B.OVERLAPPING_BOOKINGS can apply to the booking.

/** What <input type="datetime-local"> produces. The API also accepts seconds. */
const LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const IATA = /^[A-Z]{3}$/;

export const locationSchema = z.object({
  kind: z.enum(["iata", "coordinates"]),
  iataCode: z.string(),
  latitude: z.string(),
  longitude: z.string(),
});
export type LocationValues = z.infer<typeof locationSchema>;

// A leg only NORMALISES here (trim, uppercase the codes). Its RULES apply only
// when the booking is a flight (`checkLeg`, below): a lodging still carries an
// unused empty leg in its form values, and that must never fail validation.
const legSchema = z.object({
  airlineName: z.string().trim(),
  carrierCode: z.string().trim().toUpperCase(),
  flightNumber: z.string().trim(),
  departureIata: z.string().trim().toUpperCase(),
  departureLocal: z.string(),
  arrivalIata: z.string().trim().toUpperCase(),
  arrivalLocal: z.string(),
  cabinClass: z.string().trim(),
});
export type FlightLegValues = z.infer<typeof legSchema>;

export function emptyLocation(): LocationValues {
  return { kind: "iata", iataCode: "", latitude: "", longitude: "" };
}

export function emptyLeg(): FlightLegValues {
  return {
    airlineName: "",
    carrierCode: "",
    flightNumber: "",
    departureIata: "",
    departureLocal: "",
    arrivalIata: "",
    arrivalLocal: "",
    cabinClass: "",
  };
}

function checkLocation(
  location: LocationValues,
  path: string,
  ctx: z.RefinementCtx,
): void {
  if (location.kind === "iata") {
    if (!IATA.test(location.iataCode.trim().toUpperCase())) {
      ctx.addIssue({
        code: "custom",
        path: [path, "iataCode"],
        message: "Enter a 3-letter airport code, e.g. NRT",
      });
    }
    return;
  }
  const latitude = Number(location.latitude);
  const longitude = Number(location.longitude);
  if (location.latitude.trim() === "" || !(latitude >= -90 && latitude <= 90)) {
    ctx.addIssue({
      code: "custom",
      path: [path, "latitude"],
      message: "Latitude between -90 and 90",
    });
  }
  if (
    location.longitude.trim() === "" ||
    !(longitude >= -180 && longitude <= 180)
  ) {
    ctx.addIssue({
      code: "custom",
      path: [path, "longitude"],
      message: "Longitude between -180 and 180",
    });
  }
}

function checkLeg(
  leg: FlightLegValues,
  index: number,
  ctx: z.RefinementCtx,
): void {
  const issue = (field: keyof FlightLegValues, message: string) =>
    ctx.addIssue({ code: "custom", path: ["legs", index, field], message });

  if (leg.airlineName === "") issue("airlineName", "Airline is required");
  if (leg.airlineName.length > 200) issue("airlineName", "That is too long");
  if (!/^[A-Z0-9]{2,3}$/.test(leg.carrierCode)) {
    issue("carrierCode", "2 or 3 letters/digits, e.g. AY");
  }
  if (leg.flightNumber === "")
    issue("flightNumber", "Flight number is required");
  if (!IATA.test(leg.departureIata)) {
    issue("departureIata", "Enter a 3-letter airport code, e.g. CDG");
  }
  if (!LOCAL.test(leg.departureLocal)) {
    issue("departureLocal", "Enter a date and time");
  }
  if (!IATA.test(leg.arrivalIata)) {
    issue("arrivalIata", "Enter a 3-letter airport code, e.g. HEL");
  }
  if (!LOCAL.test(leg.arrivalLocal)) {
    issue("arrivalLocal", "Enter a date and time");
  }
}

/**
 * The rules depend on the type: a flight's legs are checked, any other type's
 * schedule is checked, and in an edit a non-flight's schedule is checked only
 * when the user chose to change it (the API returns no location to prefill,
 * see components/bookings).
 */
export function bookingFormSchema() {
  return z
    .object({
      type: z.enum(BOOKING_TYPES),
      title: z
        .string()
        .trim()
        .min(1, "Give the booking a title")
        .max(250, "That title is too long (250 characters at most)"),
      confirmationNumber: z.string().trim().max(120, "That is too long"),
      travelerIds: z.array(z.string()).min(1, "Assign at least one traveler"),
      /** Edit of a non-flight only: false = leave the schedule as it is. */
      changeSchedule: z.boolean(),
      startLocal: z.string(),
      start: locationSchema,
      endLocal: z.string(),
      endSameLocation: z.boolean(),
      end: locationSchema,
      legs: z.array(legSchema),
    })
    .superRefine((values, ctx) => {
      if (values.type === "flight") {
        if (values.legs.length === 0) {
          ctx.addIssue({
            code: "custom",
            path: ["legs"],
            message: "Add at least one flight leg",
          });
        }
        values.legs.forEach((leg, index) => checkLeg(leg, index, ctx));
        return;
      }
      if (!values.changeSchedule) return;

      if (!LOCAL.test(values.startLocal)) {
        ctx.addIssue({
          code: "custom",
          path: ["startLocal"],
          message: "Enter a date and time",
        });
      }
      checkLocation(values.start, "start", ctx);

      if (values.endLocal !== "") {
        if (!LOCAL.test(values.endLocal)) {
          ctx.addIssue({
            code: "custom",
            path: ["endLocal"],
            message: "Enter a date and time",
          });
        } else if (
          values.endSameLocation &&
          LOCAL.test(values.startLocal) &&
          values.endLocal < values.startLocal
        ) {
          // Same place = same zone, so the two local times can be compared here.
          ctx.addIssue({
            code: "custom",
            path: ["endLocal"],
            message: "The end must not be before the start",
          });
        }
        if (!values.endSameLocation) checkLocation(values.end, "end", ctx);
      }
    });
}

export type BookingFormValues = z.infer<ReturnType<typeof bookingFormSchema>>;
