import { z } from "zod";
import { resolveDestinationZone } from "@/lib/places";

// The destination check lives in the schema itself, not just a form-level
// hint — createTrip (lib/api/client.ts) re-parses with this same schema, so
// a trip can never be created with an unresolved (silently-UTC) zone no
// matter how it's called.
export const createTripSchema = z
  .object({
    destination: z.string().trim().min(1, "Destination is required"),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().min(1, "End date is required"),
    travelerIds: z.array(z.string()).min(1, "Select at least one traveler"),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be on or after the start date",
    path: ["endDate"],
  })
  .refine((data) => resolveDestinationZone(data.destination) != null, {
    message:
      'Unknown destination — no timezone on file for it yet. Try the exact city name (e.g. "Tokyo, Japan").',
    path: ["destination"],
  });

export type CreateTripFormValues = z.infer<typeof createTripSchema>;
