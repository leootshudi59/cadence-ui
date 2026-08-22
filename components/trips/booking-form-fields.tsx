"use client";

import { useWatch, type UseFormReturn } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FlightDetailsFields } from "@/components/trips/flight-details-fields";
import { bookingTypeLabel, formatZoneLabel } from "@/lib/bookings";
import {
  emptyFlightDetails,
  scheduleFromFlightDetails,
} from "@/lib/flight-details";
import { formatDateTime, fromLocal } from "@/lib/time";
import type { BookingType, Person } from "@/lib/api/types";
import type { CreateBookingFormValues } from "@/lib/schemas/booking";

const BOOKING_TYPES: BookingType[] = [
  "flight",
  "train",
  "lodging",
  "activity",
  "restaurant",
  "transport",
];

/**
 * Every field a booking can carry, shared between the manual "Add booking"
 * dialog and the /inbox review queue's extraction-correction form — the two
 * paths that must never drift from each other (CADENCE.md step 23). Both
 * render this exact component through the exact same createBookingSchema.
 */
export function BookingFormFields({
  form,
  tripTravelers,
}: {
  form: UseFormReturn<CreateBookingFormValues>;
  tripTravelers: Person[];
}) {
  // useWatch, not form.watch() — see new-trip-dialog.tsx's note: the latter
  // is a plain method the React Compiler can't safely memoize around.
  const type = useWatch({ control: form.control, name: "type" });
  const details = useWatch({ control: form.control, name: "details" });
  const isFlight = type === "flight";
  const schedule =
    details?.type === "flight" ? scheduleFromFlightDetails(details) : null;

  function onTypeChange(nextValue: string | null) {
    if (!nextValue) return;
    const nextType = nextValue as BookingType;
    form.setValue("type", nextType, { shouldValidate: true });
    if (nextType === "flight") {
      const current = form.getValues("details");
      if (!current || current.type !== "flight") {
        form.setValue("details", emptyFlightDetails(tripTravelers), {
          shouldValidate: true,
        });
      }
    } else if (form.getValues("details")) {
      // Clear stale flight details switching away from flight — a
      // non-flight booking must never carry a mismatched details.type.
      form.setValue("details", undefined, { shouldValidate: true });
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select value={field.value} onValueChange={onTypeChange}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {BOOKING_TYPES.map((bookingType) => (
                    <SelectItem key={bookingType} value={bookingType}>
                      {bookingTypeLabel(bookingType)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirmationNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirmation #</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name="title"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Title</FormLabel>
            <FormControl>
              <Input {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {isFlight ? (
        <div className="rounded-lg bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          {schedule ? (
            <>
              Departure{" "}
              {formatDateTime(
                fromLocal({
                  local: schedule.startLocal,
                  ianaZone: schedule.ianaZone,
                }),
              )}{" "}
              ({formatZoneLabel(schedule.ianaZone)}) · Arrival{" "}
              {formatDateTime(
                fromLocal({
                  local: schedule.endLocal,
                  ianaZone: schedule.endIanaZone,
                }),
              )}{" "}
              ({formatZoneLabel(schedule.endIanaZone)})
            </>
          ) : (
            "Computed automatically from the flight legs below, once filled in."
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="startLocal"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start (local, no zone)</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="ianaZone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Resolved zone</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Europe/Paris" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="endLocal"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End (optional)</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="endIanaZone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End zone (if different)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. America/New_York" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </>
      )}

      {isFlight && (
        <FlightDetailsFields form={form} tripTravelers={tripTravelers} />
      )}

      <div className="grid grid-cols-2 gap-3">
        <FormField
          control={form.control}
          name="price"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Price (optional)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="0.01"
                  name={field.name}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  value={field.value ?? ""}
                  onChange={(event) =>
                    field.onChange(
                      event.target.value === ""
                        ? undefined
                        : Number(event.target.value),
                    )
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="currency"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Currency</FormLabel>
              <FormControl>
                <Input placeholder="EUR" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}
