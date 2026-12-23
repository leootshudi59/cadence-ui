"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { tripFieldFor } from "@/lib/api/http/adapters/trip-input";
import { placeApiError } from "@/lib/api/http/error-messages";
import { useCreateTripMutation } from "@/lib/api/http/trips";
import { tripFormSchema, type TripFormValues } from "@/lib/schemas/trip-form";
import { ONBOARDING_PATH } from "@/lib/session/config";

const EMPTY: TripFormValues = {
  title: "",
  destination: "",
  startDate: "",
  endDate: "",
};

/**
 * "New trip" on the real API: ONE request. The destination is an airport code,
 * because that is what a person can type today (place search comes later): the
 * API answers with the city, country and time zone, and adds the owner as a
 * participant itself. Every refusal is read from the API's `code` and `field`
 * (lib/api/http/error-messages.ts): an unknown airport lands on the
 * destination, a reversed range on the end date. An account with no traveler
 * of its own (`TRAVELER_REQUIRED`) is sent to the profile setup.
 */
export function NewTripDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const createTrip = useCreateTripMutation();
  const schema = useMemo(() => tripFormSchema(), []);

  const form = useForm<TripFormValues>({
    resolver: zodResolver(schema),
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
      await createTrip.mutateAsync(values);
      onOpenChange(false);
    } catch (error) {
      const placed = placeApiError({
        error,
        fallback: "We could not create the trip. Try again.",
        fieldFor: (path) => tripFieldFor(path),
        setFieldError: (field, message) => form.setError(field, { message }),
      });
      if (placed.code === "TRAVELER_REQUIRED") {
        onOpenChange(false);
        router.push(ONBOARDING_PATH);
        return;
      }
      setFormError(placed.top);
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
            <TripFormFields form={form} />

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
