"use client";

import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { emptyLeg, type BookingFormValues } from "@/lib/schemas/booking-form";

/**
 * The legs of ONE flight booking (Paris -> Helsinki -> Tokyo is one booking
 * with two legs, so a layover can be computed between them). Each leg asks for
 * what the API needs: the airline, the flight number, and for each end an
 * AIRPORT CODE and a LOCAL time. The server resolves the airport, the city and
 * the time zone of each end, so the time is read in that airport's own zone.
 */
export function FlightLegsFields({
  form,
}: {
  form: UseFormReturn<BookingFormValues>;
}) {
  const legs = useFieldArray({ control: form.control, name: "legs" });

  return (
    <div className="flex flex-col gap-3" data-flight-legs>
      {legs.fields.map((leg, index) => (
        <div
          key={leg.id}
          className="flex flex-col gap-3 rounded-lg border border-border p-3"
          data-flight-leg={index}
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold">Leg {index + 1}</h4>
            {legs.fields.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove leg ${index + 1}`}
                onClick={() => legs.remove(index)}
              >
                <Trash2 />
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_6rem_6rem]">
            <FormField
              control={form.control}
              name={`legs.${index}.airlineName`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Airline</FormLabel>
                  <FormControl>
                    <Input placeholder="Finnair" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`legs.${index}.carrierCode`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Code</FormLabel>
                  <FormControl>
                    <Input placeholder="AY" maxLength={3} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`legs.${index}.flightNumber`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Number</FormLabel>
                  <FormControl>
                    <Input placeholder="876" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField
              control={form.control}
              name={`legs.${index}.departureIata`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>From (airport code)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="CDG"
                      maxLength={3}
                      autoCapitalize="characters"
                      autoComplete="off"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`legs.${index}.departureLocal`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Departs (local time there)</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`legs.${index}.arrivalIata`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>To (airport code)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="HEL"
                      maxLength={3}
                      autoCapitalize="characters"
                      autoComplete="off"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`legs.${index}.arrivalLocal`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Arrives (local time there)</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name={`legs.${index}.cabinClass`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cabin (optional)</FormLabel>
                <FormControl>
                  <Input placeholder="Economy" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      ))}

      {typeof form.formState.errors.legs?.message === "string" && (
        <p role="alert" className="text-sm text-destructive">
          {form.formState.errors.legs.message}
        </p>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => legs.append(emptyLeg())}
      >
        <Plus />
        Add a connecting flight
      </Button>
    </div>
  );
}
