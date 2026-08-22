import { z } from "zod";

// Holder assignment is optional at upload time on purpose — an unassigned
// ticket is a valid, visible state (see Ticket.holderId in lib/api/types.ts),
// assignable afterwards.
export const uploadTicketSchema = z.object({
  bookingId: z.string().min(1),
  fileName: z.string().trim().min(1, "Choose a file to upload"),
  holderId: z.string().min(1).nullable().optional(),
});

export type UploadTicketFormValues = z.infer<typeof uploadTicketSchema>;
