"use client";

import { useWatch, type UseFormReturn } from "react-hook-form";
import {
  FormControl,
  FormDescription,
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
import type { BookingFormValues } from "@/lib/schemas/booking-form";

const KIND_LABEL = {
  iata: "Airport code",
  coordinates: "Coordinates",
} as const;

/**
 * WHERE a booking happens: an airport code (the nearest airport is enough)
 * or latitude / longitude. The API turns it into the place's time zone, which
 * is what gives the local time above it its meaning: nothing is guessed here.
 */
export function LocationFields({
  form,
  name,
  label,
}: {
  form: UseFormReturn<BookingFormValues>;
  name: "start" | "end";
  label: string;
}) {
  const kind = useWatch({ control: form.control, name: `${name}.kind` });

  return (
    <fieldset className="flex flex-col gap-2" data-location={name}>
      <legend className="text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-[9rem_1fr] gap-3 max-sm:grid-cols-1">
        <FormField
          control={form.control}
          name={`${name}.kind`}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="sr-only">{label} type</FormLabel>
              <Select
                value={field.value}
                onValueChange={(next) => {
                  if (next) field.onChange(next);
                }}
              >
                <FormControl>
                  <SelectTrigger
                    className="w-full"
                    aria-label={`${label} type`}
                  >
                    <SelectValue>
                      {(value: string) =>
                        KIND_LABEL[value as keyof typeof KIND_LABEL] ?? value
                      }
                    </SelectValue>
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="iata">Airport code</SelectItem>
                  <SelectItem value="coordinates">Coordinates</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />

        {kind === "iata" ? (
          <FormField
            control={form.control}
            name={`${name}.iataCode`}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="sr-only">{label} airport code</FormLabel>
                <FormControl>
                  <Input
                    placeholder="NRT"
                    maxLength={3}
                    autoCapitalize="characters"
                    autoComplete="off"
                    aria-label={`${label} airport code`}
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  The airport nearest to the place, e.g. NRT. It sets this
                  booking&apos;s time zone.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name={`${name}.latitude`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="sr-only">{label} latitude</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Latitude, e.g. 35.68"
                      inputMode="decimal"
                      aria-label={`${label} latitude`}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`${name}.longitude`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="sr-only">{label} longitude</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Longitude, e.g. 139.76"
                      inputMode="decimal"
                      aria-label={`${label} longitude`}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <p className="col-span-2 text-xs text-muted-foreground">
              Decimal degrees: latitude from −90 to 90, longitude from −180 to
              180 (e.g. 35.6812, 139.7671). The time zone is worked out from the
              point, and it must be on land.
            </p>
          </div>
        )}
      </div>
    </fieldset>
  );
}
