import { z } from "zod";
import { bookingDetailsSchema } from "@/lib/api/types";
import { scheduleFromFlightDetails } from "@/lib/flight-details";

export const bookingTypeSchema = z.enum([
  "flight",
  "train",
  "lodging",
  "activity",
  "restaurant",
  "transport",
]);

// The single gate every booking passes through, whether typed by hand or
// filled from an extraction result — an extraction never creates a booking
// on its own (PRODUCT.md rule 6), it only pre-fills these fields, and
// lib/api/client.ts re-parses with this exact schema before ever pushing to
// the mock store. `ianaZone` is required and non-empty for every
// NON-flight booking — a booking can no more default to UTC than a trip can
// (see lib/schemas/trip.ts). A flight's own startLocal/ianaZone/endLocal/
// endIanaZone are never entered directly (see the refine below): they're
// derived from its details.segments' first departure and last arrival, so
// they can't drift from the segments they came from.
export const createBookingSchema = z
  .object({
    tripId: z.string().min(1),
    type: bookingTypeSchema,
    title: z.string().trim().min(1, "Title is required"),
    startLocal: z.string().optional(),
    ianaZone: z.string().trim().optional(),
    endLocal: z.string().trim().optional(),
    endIanaZone: z.string().trim().optional(),
    confirmationNumber: z.string().trim().optional(),
    // No z.coerce here on purpose — coerce gives this field an input type of
    // `unknown` distinct from its output type `number | undefined`, which
    // trips up useForm's single generic. The number input's own onChange
    // converts the string to a number (or undefined) before it ever reaches
    // RHF/Zod, so the schema can stay simply typed.
    price: z.number().optional(),
    currency: z.string().trim().optional(),
    needsVerification: z.boolean().optional(),
    rawIngestionId: z.string().optional(),
    // The polymorphic per-type payload (lib/api/types.ts). Optional at this
    // level since most booking types have no full shape yet this session —
    // the refine below is what stops a flight booking from ever carrying,
    // say, restaurant-shaped details.
    details: bookingDetailsSchema.optional(),
  })
  .refine((data) => !data.details || data.details.type === data.type, {
    message: "Booking details type must match the booking's own type",
    path: ["details"],
  })
  // A flight booking WITH details skips the plain startLocal/ianaZone
  // requirement below (its own refine, further down, requires a computable
  // schedule instead); a flight booking with no details at all (e.g. the
  // booking-import auto-create path, which has no segments to derive from)
  // falls back to the exact same plain-field requirement every other
  // booking type has always had.
  .refine(
    (data) => !!data.startLocal || (data.type === "flight" && !!data.details),
    {
      message: "Start time is required",
      path: ["startLocal"],
    },
  )
  .refine(
    (data) => !!data.ianaZone || (data.type === "flight" && !!data.details),
    {
      message:
        "Timezone could not be resolved — enter it before creating this booking",
      path: ["ianaZone"],
    },
  )
  .refine(
    (data) =>
      data.type !== "flight" ||
      !data.details ||
      (data.details.type === "flight" &&
        scheduleFromFlightDetails(data.details) != null),
    {
      message:
        "Fill in at least the first leg's departure and the last leg's arrival",
      path: ["details"],
    },
  );

export type CreateBookingFormValues = z.infer<typeof createBookingSchema>;
