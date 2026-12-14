"use client";

import { useWatch, type UseFormReturn } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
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
import { FlightLegsFields } from "@/components/bookings/flight-legs-fields";
import { LocationFields } from "@/components/bookings/location-fields";
import { TravelerCheckboxes } from "@/components/bookings/traveler-checkboxes";
import {
  BOOKING_TYPES,
  bookingTypeLabel,
  type BookingType,
  type BookingView,
} from "@/lib/api/http/adapters/booking";
import type { ParticipantView } from "@/lib/api/http/adapters/trip";
import { formatZoneLabel } from "@/lib/bookings";
import { emptyLeg, type BookingFormValues } from "@/lib/schemas/booking-form";
import { formatDateTime, fromLocal } from "@/lib/time";

function scheduleLabels(type: BookingType): { start: string; end: string } {
  switch (type) {
    case "lodging":
      return { start: "Check-in", end: "Check-out (optional)" };
    case "train":
    case "transport":
      return { start: "Departs", end: "Arrives (optional)" };
    default:
      return { start: "Starts", end: "Ends (optional)" };
  }
}

/**
 * Every field of a REAL booking, for the "Add booking" and "Edit booking"
 * dialogs alike (the mock inbox review keeps its own form until the booking
 * import exists, Phase 6).
 */
export function BookingFields({
  form,
  participants,
  mode,
  original,
}: {
  form: UseFormReturn<BookingFormValues>;
  participants: readonly ParticipantView[];
  mode: "create" | "edit";
  original?: BookingView | undefined;
}) {
  // useWatch, not form.watch(): the latter is a plain method the React
  // Compiler cannot safely memoize around (see new-trip-dialog's note).
  const type = useWatch({ control: form.control, name: "type" });
  const changeSchedule = useWatch({
    control: form.control,
    name: "changeSchedule",
  });
  const endLocal = useWatch({ control: form.control, name: "endLocal" });
  const endSameLocation = useWatch({
    control: form.control,
    name: "endSameLocation",
  });

  const labels = scheduleLabels(type);
  const showSchedule =
    type !== "flight" && (mode === "create" || changeSchedule);

  function onTypeChange(next: string | null) {
    if (!next) return;
    form.setValue("type", next as BookingType, { shouldValidate: true });
    if (next === "flight" && form.getValues("legs").length === 0) {
      form.setValue("legs", [emptyLeg()]);
    }
  }

  const currentStart =
    original && original.type !== "flight"
      ? fromLocal({ local: original.startLocal, ianaZone: original.ianaZone })
      : null;
  const currentEnd =
    original && original.type !== "flight" && original.endLocal !== null
      ? fromLocal({
          local: original.endLocal,
          ianaZone: original.endIanaZone ?? original.ianaZone,
        })
      : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select
                value={field.value}
                onValueChange={onTypeChange}
                disabled={mode === "edit"}
              >
                <FormControl>
                  <SelectTrigger className="w-full" aria-label="Booking type">
                    <SelectValue>
                      {(value: string) =>
                        bookingTypeLabel(value as BookingType)
                      }
                    </SelectValue>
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
              <FormLabel>Confirmation # (optional)</FormLabel>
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
              <Input
                placeholder={
                  type === "flight" ? "Paris → Tokyo" : "e.g. Hotel Gracery"
                }
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {type === "flight" ? (
        <FlightLegsFields form={form} />
      ) : (
        <div className="flex flex-col gap-3" data-booking-schedule>
          {mode === "edit" && (
            <div className="flex flex-col gap-2 rounded-lg bg-muted/30 px-3 py-2 text-sm">
              <p className="text-xs text-muted-foreground">
                Now:{" "}
                {currentStart && (
                  <>
                    {formatDateTime(currentStart)} (
                    {formatZoneLabel(original?.ianaZone ?? "")})
                    {currentEnd && ` – ${formatDateTime(currentEnd)}`}
                  </>
                )}
              </p>
              <FormField
                control={form.control}
                name="changeSchedule"
                render={({ field }) => (
                  <label className="flex items-center gap-2">
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(checked) =>
                        field.onChange(checked === true)
                      }
                    />
                    Change the date, time or location
                  </label>
                )}
              />
              {!changeSchedule && (
                <p className="text-xs text-muted-foreground">
                  The location of a booking is not shown back, so changing the
                  schedule means entering the location again.
                </p>
              )}
            </div>
          )}

          {showSchedule && (
            <>
              <FormField
                control={form.control}
                name="startLocal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{labels.start} (local time there)</FormLabel>
                    <FormControl>
                      <Input type="datetime-local" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <LocationFields form={form} name="start" label="Location" />

              <FormField
                control={form.control}
                name="endLocal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{labels.end} (local time there)</FormLabel>
                    <FormControl>
                      <Input type="datetime-local" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {endLocal !== "" && (
                <>
                  <FormField
                    control={form.control}
                    name="endSameLocation"
                    render={({ field }) => (
                      <label className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={(checked) =>
                            field.onChange(checked === true)
                          }
                        />
                        Same location as the start
                      </label>
                    )}
                  />
                  {!endSameLocation && (
                    <LocationFields
                      form={form}
                      name="end"
                      label="End location"
                    />
                  )}
                </>
              )}
            </>
          )}
        </div>
      )}

      <TravelerCheckboxes form={form} participants={participants} />
    </div>
  );
}
