"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { TripFormFields } from "@/components/trips/trip-form-fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import type { TripView } from "@/lib/api/http/adapters/trip";
import {
  tripFieldFor,
  tripToFormValues,
} from "@/lib/api/http/adapters/trip-input";
import { placeApiError } from "@/lib/api/http/error-messages";
import { useUpdateTripMutation } from "@/lib/api/http/trips";
import { tripFormSchema, type TripFormValues } from "@/lib/schemas/trip-form";

function EditTripBody({
  trip,
  onDone,
}: {
  trip: TripView;
  onDone: () => void;
}) {
  const updateTrip = useUpdateTripMutation(trip.id);
  const [formError, setFormError] = useState<string | null>(null);
  const customLocation = trip.destinationIataCode === null;
  const schema = useMemo(
    () => tripFormSchema({ destinationOptional: customLocation }),
    [customLocation],
  );

  const form = useForm<TripFormValues>({
    resolver: zodResolver(schema),
    defaultValues: tripToFormValues(trip),
  });

  async function onSubmit(values: TripFormValues) {
    setFormError(null);
    try {
      await updateTrip.mutateAsync({ trip, values });
      onDone();
    } catch (error) {
      const placed = placeApiError({
        error,
        fallback: "We could not save the trip. Try again.",
        fieldFor: (path) => tripFieldFor(path),
        setFieldError: (field, message) => form.setError(field, { message }),
      });
      setFormError(placed.top);
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
        noValidate
        className="flex flex-col gap-4"
      >
        <TripFormFields form={form} customLocation={customLocation} />

        {formError && (
          <p role="alert" className="text-sm text-destructive" data-form-error>
            {formError}
          </p>
        )}

        <DialogFooter>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Saving…" : "Save changes"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

/**
 * "Edit trip" (name, destination, dates) on the real API: `PATCH /trips/{id}`
 * with only what changed. The destination is prefilled from the trip's airport
 * code (or says "custom location" for a trip created from coordinates). Same
 * fields, help and error placement as "New trip". After saving, the trip, its
 * bookings and alerts and the trips list are refreshed, no reload needed.
 * Controlled (the page owns `open`); the body is mounted only while open, so
 * every opening starts from the saved trip.
 */
export function EditTripDialog({
  trip,
  open,
  onOpenChange,
}: {
  trip: TripView;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-trip-dialog="edit">
        <DialogHeader>
          <DialogTitle>Edit trip</DialogTitle>
          <DialogDescription>
            Change what is wrong; the rest is kept. The destination&apos;s time
            zone is resolved for you.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <EditTripBody trip={trip} onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}
