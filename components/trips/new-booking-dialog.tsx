"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { BookingFormDialog } from "@/components/bookings/booking-form-dialog";
import { Button } from "@/components/ui/button";
import type { ParticipantView } from "@/lib/api/http/adapters/trip";

/**
 * "Add booking" on a REAL trip: posts to the API through the shared booking
 * fields (components/bookings), with every participant assigned by default.
 * (The mock "import a booking" flow is not offered on real trips: it belongs
 * to the LLM parsing phase.)
 */
export function NewBookingDialog({
  tripId,
  participants,
}: {
  tripId: string;
  participants: readonly ParticipantView[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Plus />
        Add booking
      </Button>
      <BookingFormDialog
        mode="create"
        tripId={tripId}
        participants={participants}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
