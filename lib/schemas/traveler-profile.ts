import { z } from "zod";

// Every field is optional on purpose (PRODUCT.md feature 3): a traveler with
// no constraints at all is a normal, valid profile, not an incomplete one.
// Numeric/time fields use the same pattern as lib/schemas/booking.ts's
// `price` — the input's own onChange converts an empty string to `undefined`
// before it reaches RHF/Zod, so "no limit set" and "0" stay distinguishable.
export const travelerProfileSchema = z.object({
  maxWalkKmPerDay: z.number().min(0, "Must be 0 or more").optional(),
  wheelchair: z.boolean(),
  earliestWakeTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm")
    .optional(),
  afternoonBreakMinutes: z.number().min(0, "Must be 0 or more").optional(),
  // Free-text tags, not a fixed enum — a dropdown can never list every
  // possible allergy or diet, so the form must accept whatever a traveler
  // actually needs recorded.
  dietary: z.array(z.string().trim().min(1)),
  allergies: z.array(z.string().trim().min(1)),
  childAge: z
    .number()
    .min(0, "Must be 0 or more")
    .max(17, "Enter an adult's age as no age at all")
    .optional(),
});

export type TravelerProfileFormValues = z.infer<typeof travelerProfileSchema>;
