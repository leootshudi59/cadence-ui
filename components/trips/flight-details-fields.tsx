"use client";

import { Plane, Plus, Trash2 } from "lucide-react";
import {
  useFieldArray,
  useWatch,
  type Control,
  type UseFormReturn,
} from "react-hook-form";
import { Button } from "@/components/ui/button";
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
import { Separator } from "@/components/ui/separator";
import {
  CHECK_IN_STATUS_LABEL,
  emptyFlightSegment,
  layoverBetweenSegments,
} from "@/lib/flight-details";
import { lookupAirlineName, lookupAirport } from "@/lib/iata";
import { formatDuration } from "@/lib/time";
import {
  FLIGHT_TRAVELER_CHECK_IN_STATUSES,
  type FlightDetails,
  type Person,
} from "@/lib/api/types";
import type { CreateBookingFormValues } from "@/lib/schemas/booking";

const CHECK_IN_UNSET = "__unset__";

// Base UI's Select.Value only resolves a selected item's label when the
// Root is given an explicit `items` map — otherwise it shows the raw value
// (e.g. the "__unset__" sentinel itself) instead of "Not recorded". Same
// bug/fix as ticket-holder-picker.tsx's step-22 note.
const CHECK_IN_SELECT_ITEMS: Record<string, string> = {
  [CHECK_IN_UNSET]: "Not recorded",
  ...Object.fromEntries(
    FLIGHT_TRAVELER_CHECK_IN_STATUSES.map((status) => [
      status,
      CHECK_IN_STATUS_LABEL[status],
    ]),
  ),
};

/**
 * Only ever mounted when the shared booking form's `type` is "flight", and
 * every place that sets `details` in that branch (BookingFormFields' type
 * switch, "Add connecting flight" below) always shapes it as FlightDetails —
 * so this cast is safe despite CreateBookingFormValues["details"] being a
 * union over every booking type. Narrowing it lets useFieldArray/FormField
 * use real, typed paths (details.segments.N.…) instead of `any`.
 */
function useFlightControl(form: UseFormReturn<CreateBookingFormValues>) {
  return form.control as unknown as Control<{ details: FlightDetails }>;
}

export function FlightDetailsFields({
  form,
  tripTravelers,
}: {
  form: UseFormReturn<CreateBookingFormValues>;
  tripTravelers: Person[];
}) {
  const control = useFlightControl(form);
  const { fields, append, remove } = useFieldArray({
    control,
    name: "details.segments",
  });
  const segments = useWatch({ control, name: "details.segments" });

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border p-3">
      <FormField
        control={control}
        name="details.bookingReference"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Booking reference / PNR</FormLabel>
            <FormControl>
              <Input placeholder="e.g. XJ7K9P" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {fields.map((segmentField, index) => (
        <div key={segmentField.id} className="flex flex-col gap-3">
          {index > 0 && (
            <LayoverSummary
              arrivingSegment={segments?.[index - 1]}
              departingSegment={segments?.[index]}
            />
          )}

          <div className="flex flex-col gap-3 rounded-lg bg-muted/30 p-3">
            <div className="flex items-center justify-between">
              <h4 className="flex items-center gap-1.5 text-sm font-semibold">
                <Plane className="size-3.5 shrink-0 text-muted-foreground" />
                Leg {index + 1}
              </h4>
              {fields.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove leg ${index + 1}`}
                  onClick={() => remove(index)}
                >
                  <Trash2 />
                </Button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={control}
                name={`details.segments.${index}.carrierCode`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Carrier code</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. AF"
                        {...field}
                        onBlur={(event) => {
                          field.onBlur();
                          const currentAirline = form.getValues(
                            `details.segments.${index}.airlineName`,
                          );
                          if (!currentAirline) {
                            const name = lookupAirlineName(event.target.value);
                            if (name) {
                              form.setValue(
                                `details.segments.${index}.airlineName`,
                                name,
                              );
                            }
                          }
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name={`details.segments.${index}.airlineName`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Airline</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Air France" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={control}
                name={`details.segments.${index}.flightNumber`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Flight number (without the carrier code)
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. 1234" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name={`details.segments.${index}.aircraftType`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Aircraft (optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Airbus A350" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={control}
                name={`details.segments.${index}.cabinClass`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cabin class (optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Economy" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name={`details.segments.${index}.fareType`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fare type (optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Flex" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={control}
                name={`details.segments.${index}.operatingCarrierName`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Operated by (if a codeshare)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Leave blank if operated by the carrier above"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name={`details.segments.${index}.operatingCarrierCode`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Operating carrier code</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. KL" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator />

            <AirportEndpointFields
              control={control}
              segmentIndex={index}
              endpoint="departure"
              label="Departure"
              onIataResolved={(iataCode) => {
                const info = lookupAirport(iataCode);
                if (!info) return;
                form.setValue(
                  `details.segments.${index}.departure.airportName`,
                  info.name,
                );
                form.setValue(
                  `details.segments.${index}.departure.city`,
                  info.city,
                );
                form.setValue(
                  `details.segments.${index}.departure.ianaZone`,
                  info.ianaZone,
                );
              }}
            />

            <FormField
              control={control}
              name={`details.segments.${index}.checkInOpensLocal`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Check-in opens (local, optional)</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <AirportEndpointFields
              control={control}
              segmentIndex={index}
              endpoint="arrival"
              label="Arrival"
              onIataResolved={(iataCode) => {
                const info = lookupAirport(iataCode);
                if (!info) return;
                form.setValue(
                  `details.segments.${index}.arrival.airportName`,
                  info.name,
                );
                form.setValue(
                  `details.segments.${index}.arrival.city`,
                  info.city,
                );
                form.setValue(
                  `details.segments.${index}.arrival.ianaZone`,
                  info.ianaZone,
                );
              }}
            />

            {tripTravelers.length > 0 && (
              <>
                <Separator />
                <h5 className="text-xs font-semibold text-muted-foreground uppercase">
                  Seats & baggage
                </h5>
                <div className="flex flex-col gap-3">
                  {tripTravelers.map((traveler, travelerIndex) => (
                    <div
                      key={traveler.id}
                      className="flex flex-col gap-2 rounded-lg ring-1 ring-border p-2.5"
                    >
                      <p className="text-sm font-medium">{traveler.name}</p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <FormField
                          control={control}
                          name={`details.segments.${index}.travelers.${travelerIndex}.seat`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs">Seat</FormLabel>
                              <FormControl>
                                <Input placeholder="e.g. 14C" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={control}
                          name={`details.segments.${index}.travelers.${travelerIndex}.baggage.cabin`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs">
                                Cabin bag
                              </FormLabel>
                              <FormControl>
                                <Input placeholder="e.g. 1x8kg" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={control}
                          name={`details.segments.${index}.travelers.${travelerIndex}.baggage.checked`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs">
                                Checked bag
                              </FormLabel>
                              <FormControl>
                                <Input placeholder="e.g. 1x23kg" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={control}
                          name={`details.segments.${index}.travelers.${travelerIndex}.checkInStatus`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs">
                                Check-in
                              </FormLabel>
                              <Select
                                items={CHECK_IN_SELECT_ITEMS}
                                value={field.value ?? CHECK_IN_UNSET}
                                onValueChange={(value) =>
                                  field.onChange(
                                    value === CHECK_IN_UNSET
                                      ? undefined
                                      : value,
                                  )
                                }
                              >
                                <FormControl>
                                  <SelectTrigger className="w-full">
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value={CHECK_IN_UNSET}>
                                    Not recorded
                                  </SelectItem>
                                  {FLIGHT_TRAVELER_CHECK_IN_STATUSES.map(
                                    (status) => (
                                      <SelectItem key={status} value={status}>
                                        {CHECK_IN_STATUS_LABEL[status]}
                                      </SelectItem>
                                    ),
                                  )}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={() => append(emptyFlightSegment(tripTravelers))}
      >
        <Plus />
        Add connecting flight
      </Button>
    </div>
  );
}

function AirportEndpointFields({
  control,
  segmentIndex,
  endpoint,
  label,
  onIataResolved,
}: {
  control: Control<{ details: FlightDetails }>;
  segmentIndex: number;
  endpoint: "departure" | "arrival";
  label: string;
  onIataResolved: (iataCode: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <h5 className="text-xs font-semibold text-muted-foreground uppercase">
        {label}
      </h5>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <FormField
          control={control}
          name={`details.segments.${segmentIndex}.${endpoint}.iataCode`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Airport (IATA)</FormLabel>
              <FormControl>
                <Input
                  placeholder="e.g. CDG"
                  {...field}
                  onBlur={(event) => {
                    field.onBlur();
                    onIataResolved(event.target.value);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`details.segments.${segmentIndex}.${endpoint}.terminal`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Terminal (optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g. 2E" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`details.segments.${segmentIndex}.${endpoint}.gate`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Gate (optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g. K12" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`details.segments.${segmentIndex}.${endpoint}.local`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Local time</FormLabel>
              <FormControl>
                <Input type="datetime-local" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField
          control={control}
          name={`details.segments.${segmentIndex}.${endpoint}.airportName`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Airport name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Paris Charles de Gaulle" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`details.segments.${segmentIndex}.${endpoint}.city`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>City</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Paris" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <FormField
        control={control}
        name={`details.segments.${segmentIndex}.${endpoint}.ianaZone`}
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
  );
}

function LayoverSummary({
  arrivingSegment,
  departingSegment,
}: {
  arrivingSegment: FlightDetails["segments"][number] | undefined;
  departingSegment: FlightDetails["segments"][number] | undefined;
}) {
  if (!arrivingSegment || !departingSegment) {
    return null;
  }
  const layover = layoverBetweenSegments(arrivingSegment, departingSegment);
  return (
    <p className="rounded-lg bg-muted px-3 py-1.5 text-xs text-muted-foreground">
      {layover
        ? `Layover in ${arrivingSegment.arrival.city || arrivingSegment.arrival.iataCode || "this stop"}: ${formatDuration(layover)}`
        : "Layover — fill in both legs' times to see the connection window."}
    </p>
  );
}
