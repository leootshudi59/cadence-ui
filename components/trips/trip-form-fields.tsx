"use client";

import type { UseFormReturn } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { TripFormValues } from "@/lib/schemas/trip-form";

/**
 * The fields of the trip form, shared by "New trip" and "Edit trip" so the
 * labels, the help and (through `placeApiError` + `tripFieldFor`) the error
 * placement are the same in both.
 *
 * `customLocation` is set when the trip being edited was created from
 * coordinates: it has no airport code to prefill, so the destination says so
 * and an empty field keeps it.
 */
export function TripFormFields({
  form,
  customLocation = false,
}: {
  form: UseFormReturn<TripFormValues>;
  customLocation?: boolean;
}) {
  return (
    <>
      <FormField
        control={form.control}
        name="title"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Trip name</FormLabel>
            <FormControl>
              <Input placeholder="e.g. Spring in Tokyo" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="destination"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Destination</FormLabel>
            <FormControl>
              <Input
                placeholder={customLocation ? "Custom location" : "NRT"}
                maxLength={3}
                autoCapitalize="characters"
                autoComplete="off"
                {...field}
              />
            </FormControl>
            <FormDescription>
              {customLocation
                ? "This trip's destination is a custom location (set by coordinates). Leave this empty to keep it, or enter an airport code to replace it."
                : "Airport code, e.g. NRT. Searching by city name comes later."}
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="startDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Start date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="endDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>End date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Dates are in the destination&apos;s local calendar.
        </p>
      </div>
    </>
  );
}
