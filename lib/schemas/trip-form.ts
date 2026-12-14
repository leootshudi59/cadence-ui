import { z } from "zod";

// The real "New trip" form. The destination is an AIRPORT CODE because that
// is what the API can resolve today (or coordinates); place search is a later
// backend step (B8). The date order is checked HERE so that the API's 422,
// which also covers "end before start", can only mean "could not place the
// destination".
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date");

export const tripFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Give your trip a name")
      .max(200, "That name is too long (200 characters at most)"),
    destination: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, "Enter a 3-letter airport code, e.g. NRT"),
    startDate: dateOnly,
    endDate: dateOnly,
  })
  .refine((values) => values.endDate >= values.startDate, {
    path: ["endDate"],
    error: "End date must be on or after the start date",
  });

export type TripFormValues = z.infer<typeof tripFormSchema>;
