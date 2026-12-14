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
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/http/errors";
import { useBootstrap } from "@/lib/api/http/profile";
import {
  TripSetupError,
  isUnplaceableDestination,
  useCreateTripMutation,
} from "@/lib/api/http/trips";
import { tripFormSchema, type TripFormValues } from "@/lib/schemas/trip-form";

function failureMessage(error: unknown): string {
  if (error instanceof TripSetupError) return error.message;
  if (error instanceof ApiError && error.kind === "network") {
    return "Could not reach the server. Check your connection and retry.";
  }
  if (error instanceof ApiError && error.kind === "rate_limited") {
    return "Too many attempts. Try again later.";
  }
  return "We could not create the trip. Try again.";
}

const EMPTY: TripFormValues = {
  title: "",
  destination: "",
  startDate: "",
  endDate: "",
};

/**
 * "New trip" on the real API. The destination is an airport code, because
 * that is what the API can resolve today (place search comes later): the API
 * answers with the city, country and time zone, which the new trip's card then
 * shows. An unplaceable code is a 422, shown on the destination field.
 */
export function NewTripDialog() {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const bootstrap = useBootstrap();
  const createTrip = useCreateTripMutation(
    bootstrap.status === "complete" ? bootstrap.ownTraveler.id : undefined,
  );

  const form = useForm<TripFormValues>({
    resolver: zodResolver(tripFormSchema),
    defaultValues: EMPTY,
  });

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      form.reset(EMPTY);
      setFormError(null);
      createTrip.reset();
    }
  }

  async function onSubmit(values: TripFormValues) {
    setFormError(null);
    try {
      await createTrip.mutateAsync({
        title: values.title,
        iataCode: values.destination,
        startDate: values.startDate,
        endDate: values.endDate,
      });
      onOpenChange(false);
    } catch (error) {
      if (isUnplaceableDestination(error)) {
        form.setError("destination", {
          message: "We couldn't place this destination",
        });
      } else {
        setFormError(failureMessage(error));
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={
          // Taller than the button's own default size — this is the page's
          // one primary CTA, sized to match the search bar it sits next to
          // (trip-search-bar.tsx's h-11/h-12), not the compact form-control
          // height used everywhere else.
          <Button className="h-11 sm:h-12">
            <Plus />
            New trip
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New trip</DialogTitle>
          <DialogDescription>
            The destination&apos;s time zone is resolved for you — never typed
            or guessed.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
            noValidate
            className="flex flex-col gap-4"
          >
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
                      placeholder="NRT"
                      maxLength={3}
                      autoCapitalize="characters"
                      autoComplete="off"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Airport code, e.g. NRT. Searching by city name comes later.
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

            {formError && (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            )}

            <DialogFooter>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Creating…" : "Create trip"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
