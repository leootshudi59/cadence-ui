import { z } from "zod";

// The REAL trip form, for creating and editing. The destination is an AIRPORT
// CODE: that is what a person can type today (place search is a later backend
// step, B8). A trip the API holds as a "custom location" (created from
// coordinates elsewhere) has no code; its edit form may leave the destination
// empty, which keeps it.
//
// The date ORDER is not checked here: the API answers a reversed range with
// `DATE_RANGE_INVALID` on `endDate`, which the form shows under that input
// (one rule, one place).
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date");

export function tripFormSchema({
  destinationOptional = false,
}: { destinationOptional?: boolean } = {}) {
  const airportCode = z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Enter a 3-letter airport code, e.g. NRT");
  return z.object({
    title: z
      .string()
      .trim()
      .min(1, "Give your trip a name")
      .max(200, "That name is too long (200 characters at most)"),
    destination: destinationOptional
      ? z.union([z.literal(""), airportCode])
      : airportCode,
    startDate: dateOnly,
    endDate: dateOnly,
  });
}

export type TripFormValues = z.infer<ReturnType<typeof tripFormSchema>>;
