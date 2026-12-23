import type { components } from "@/lib/api/generated/schema";
import type { TripFormValues } from "@/lib/schemas/trip-form";
import type { TripView } from "./trip";

// Form values <-> the API's trip request bodies (the inverse of trip.ts), and
// the map from the API's `field` paths to the form's inputs.

type Schemas = components["schemas"];
export type CreateTripBody = Schemas["CreateTripDto"];
export type UpdateTripBody = Schemas["UpdateTripDto"];

export function toCreateTripBody(values: TripFormValues): CreateTripBody {
  return {
    title: values.title,
    destination: { source: "iata", iataCode: values.destination },
    startDate: values.startDate,
    endDate: values.endDate,
  };
}

/** The edit form's starting point: the trip as it is. A custom location has no code to prefill. */
export function tripToFormValues(trip: TripView): TripFormValues {
  return {
    title: trip.title,
    destination: trip.destinationIataCode ?? "",
    startDate: trip.startDate,
    endDate: trip.endDate,
  };
}

/**
 * Only what changed. The destination is sent when a code is entered and
 * differs from the current one (an empty field on a custom location keeps it).
 */
export function toUpdateTripBody(
  values: TripFormValues,
  original: TripView,
): UpdateTripBody {
  const body: UpdateTripBody = {};
  if (values.title !== original.title) body.title = values.title;
  if (
    values.destination !== "" &&
    values.destination !== original.destinationIataCode
  ) {
    body.destination = { source: "iata", iataCode: values.destination };
  }
  if (values.startDate !== original.startDate) {
    body.startDate = values.startDate;
  }
  if (values.endDate !== original.endDate) body.endDate = values.endDate;
  return body;
}

export type TripFieldName = keyof TripFormValues;

/**
 * The form input an API `field` path (`destination.iataCode`, `endDate`…)
 * belongs to, or null when the form has no such input (the message then goes
 * to the top of the form).
 */
export function tripFieldFor(path: string | undefined): TripFieldName | null {
  if (path === undefined) return null;
  if (path === "title") return "title";
  if (path === "destination" || path.startsWith("destination.")) {
    return "destination";
  }
  if (path === "startDate") return "startDate";
  if (path === "endDate") return "endDate";
  return null;
}
