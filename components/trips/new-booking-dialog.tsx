"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { BookingFormFields } from "@/components/trips/booking-form-fields";
import { useCreateBookingMutation } from "@/lib/api/queries";
import {
  createBookingSchema,
  type CreateBookingFormValues,
} from "@/lib/schemas/booking";
import type { Person } from "@/lib/api/types";

/**
 * The manual counterpart to ImportBookingDialog — the same
 * createBookingSchema, rendered through the same <BookingFormFields/> the
 * /inbox review queue uses to correct an extraction, so the two entry
 * points can never drift from each other (CADENCE.md step 23).
 */
export function NewBookingDialog({
  tripId,
  tripTravelers,
}: {
  tripId: string;
  tripTravelers: Person[];
}) {
  const [open, setOpen] = useState(false);
  const createBookingMutation = useCreateBookingMutation();

  const form = useForm<CreateBookingFormValues>({
    resolver: zodResolver(createBookingSchema),
    defaultValues: {
      tripId,
      type: "activity",
      title: "",
      startLocal: "",
      ianaZone: "",
      endLocal: "",
      endIanaZone: "",
      confirmationNumber: "",
      currency: "",
    },
  });

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      form.reset();
      createBookingMutation.reset();
    }
  }

  function onSubmit(values: CreateBookingFormValues) {
    createBookingMutation.mutate(values, {
      onSuccess: () => onOpenChange(false),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={
          <Button variant="outline">
            <Plus />
            Add booking
          </Button>
        }
      />
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add a booking</DialogTitle>
          <DialogDescription>
            Enter a booking by hand — a flight&apos;s full itinerary (legs,
            seats, baggage) can be entered here too.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
            className="flex flex-col gap-4"
          >
            <BookingFormFields form={form} tripTravelers={tripTravelers} />

            {createBookingMutation.isError && (
              <p className="text-sm text-destructive">
                {createBookingMutation.error.message}
              </p>
            )}

            <DialogFooter>
              <Button type="submit" disabled={createBookingMutation.isPending}>
                {createBookingMutation.isPending
                  ? "Creating…"
                  : "Create booking"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
