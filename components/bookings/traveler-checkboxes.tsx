"use client";

import { type UseFormReturn, useWatch } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import type { ParticipantView } from "@/lib/api/http/adapters/trip";
import type { BookingFormValues } from "@/lib/schemas/booking-form";

/**
 * Who this booking is for. A booking is ALWAYS assigned to at least one
 * traveler (the form refuses to save otherwise): a booking with nobody on it
 * would never be compared by the overlap rule (B.OVERLAPPING_BOOKINGS needs a
 * shared traveler). Everyone on the trip is ticked by default.
 */
export function TravelerCheckboxes({
  form,
  participants,
}: {
  form: UseFormReturn<BookingFormValues>;
  participants: readonly ParticipantView[];
}) {
  const selected = useWatch({ control: form.control, name: "travelerIds" });

  return (
    <FormField
      control={form.control}
      name="travelerIds"
      render={() => (
        <FormItem data-booking-travelers-field>
          <FormLabel>Travelers</FormLabel>
          {participants.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              This trip has no participants yet, so a booking cannot be assigned
              to anyone.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {participants.map((participant) => (
                <label
                  key={participant.id}
                  className="flex items-center gap-2 text-sm"
                >
                  <Checkbox
                    checked={selected.includes(participant.id)}
                    onCheckedChange={(checked) => {
                      form.setValue(
                        "travelerIds",
                        checked
                          ? [...selected, participant.id]
                          : selected.filter((id) => id !== participant.id),
                        { shouldValidate: true },
                      );
                    }}
                  />
                  {participant.name}
                </label>
              ))}
            </div>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
