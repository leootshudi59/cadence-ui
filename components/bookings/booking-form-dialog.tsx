"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { BookingFields } from "@/components/bookings/booking-fields";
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
import { Skeleton } from "@/components/ui/skeleton";
import type {
  BookingTravelerDto,
  BookingView,
} from "@/lib/api/http/adapters/booking";
import {
  bookingFieldFor,
  bookingToFormValues,
  flightTravelerIds,
  newBookingFormValues,
} from "@/lib/api/http/adapters/booking-input";
import type { ParticipantView } from "@/lib/api/http/adapters/trip";
import { placeApiError } from "@/lib/api/http/error-messages";
import {
  useBookingTravelersQuery,
  useCreateBookingMutation,
  useUpdateBookingMutation,
} from "@/lib/api/http/bookings";
import {
  bookingFormSchema,
  type BookingFormValues,
} from "@/lib/schemas/booking-form";

const schema = bookingFormSchema();

function BookingFormBody({
  mode,
  tripId,
  participants,
  booking,
  assignments,
  initialTravelerIds,
  onDone,
}: {
  mode: "create" | "edit";
  tripId: string;
  participants: readonly ParticipantView[];
  booking: BookingView | null;
  /** A non-flight's current assignments (empty for a flight or a new booking). */
  assignments: readonly BookingTravelerDto[];
  initialTravelerIds: readonly string[];
  onDone: () => void;
}) {
  const createBooking = useCreateBookingMutation(tripId);
  const updateBooking = useUpdateBookingMutation(tripId);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(schema),
    defaultValues:
      mode === "edit" && booking
        ? bookingToFormValues(booking, initialTravelerIds)
        : newBookingFormValues(participants.map((p) => p.id)),
  });

  async function onSubmit(values: BookingFormValues) {
    setFormError(null);
    try {
      if (mode === "edit" && booking) {
        await updateBooking.mutateAsync({ booking, values, assignments });
      } else {
        await createBooking.mutateAsync(values);
      }
      onDone();
    } catch (error) {
      // Each refusal is read from the API's `code` and `field`: it lands under
      // the input the API names, else at the top of the form.
      const placed = placeApiError({
        error,
        fallback: "We could not save the booking. Try again.",
        fieldFor: (path, code) => bookingFieldFor(path, code, values),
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
        <BookingFields
          form={form}
          participants={participants}
          mode={mode}
          original={booking ?? undefined}
        />

        {formError && (
          <p role="alert" className="text-sm text-destructive" data-form-error>
            {formError}
          </p>
        )}

        <DialogFooter>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting
              ? mode === "edit"
                ? "Saving…"
                : "Creating…"
              : mode === "edit"
                ? "Save changes"
                : "Create booking"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

/**
 * The booking form in a dialog, for adding and for editing (controlled: the
 * caller owns `open`). Editing a flight prefills its legs; editing any other
 * type first reads who is assigned (the booking response does not carry that).
 * The body is only mounted while open, so every opening starts from fresh
 * values.
 */
export function BookingFormDialog({
  mode,
  tripId,
  participants,
  booking = null,
  open,
  onOpenChange,
}: {
  mode: "create" | "edit";
  tripId: string;
  participants: readonly ParticipantView[];
  booking?: BookingView | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const needsAssignments =
    open && mode === "edit" && booking !== null && booking.type !== "flight";
  const assignmentsQuery = useBookingTravelersQuery(
    tripId,
    booking?.id ?? "",
    needsAssignments,
  );

  const ready =
    mode === "create" ||
    (booking !== null &&
      (booking.type === "flight" || assignmentsQuery.data !== undefined));

  const initialTravelerIds =
    booking === null
      ? []
      : booking.type === "flight"
        ? flightTravelerIds(booking)
        : (assignmentsQuery.data ?? []).map((a) => a.travelerId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl" data-booking-dialog={mode}>
        <DialogHeader>
          <DialogTitle>
            {mode === "edit" ? "Edit booking" : "Add a booking"}
          </DialogTitle>
          <DialogDescription>
            {mode === "edit"
              ? "Change what is wrong; the rest is kept."
              : "Enter a booking by hand. Places are airport codes and times are local there: the time zone of each place is resolved for you."}
          </DialogDescription>
        </DialogHeader>

        {!ready && assignmentsQuery.isError ? (
          <p role="alert" className="text-sm text-destructive">
            The booking&apos;s travelers could not be loaded. Close this and try
            again.
          </p>
        ) : !ready ? (
          <Skeleton className="h-48 w-full rounded-lg" />
        ) : (
          <BookingFormBody
            mode={mode}
            tripId={tripId}
            participants={participants}
            booking={booking}
            assignments={assignmentsQuery.data ?? []}
            initialTravelerIds={initialTravelerIds}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
