"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { BookingFormFields } from "@/components/trips/booking-form-fields";
import {
  useCadencersQuery,
  useRejectReviewItemMutation,
  useResolveReviewItemMutation,
} from "@/lib/api/queries";
import { resolveIataZone } from "@/lib/iata";
import {
  createBookingSchema,
  type CreateBookingFormValues,
} from "@/lib/schemas/booking";
import type {
  RawIngestionSource,
  ReviewQueueItem,
  Trip,
} from "@/lib/api/types";

const SOURCE_LABEL: Record<RawIngestionSource, string> = {
  "email-text": "Pasted email text",
  pdf: "PDF",
  screenshot: "Screenshot",
};

export function ReviewQueueItemCard({
  item,
  trip,
}: {
  item: ReviewQueueItem;
  /** Undefined only if the trip the import was submitted against no longer resolves. */
  trip: Trip | undefined;
}) {
  const resolveMutation = useResolveReviewItemMutation();
  const rejectMutation = useRejectReviewItemMutation();
  const cadencersQuery = useCadencersQuery();

  const tripTravelers = (cadencersQuery.data ?? []).filter((person) =>
    trip?.travelerIds.includes(person.id),
  );

  const resolvedStartZone = resolveIataZone(item.extraction.fields.startIata);
  const resolvedEndZone = item.extraction.fields.endIata
    ? resolveIataZone(item.extraction.fields.endIata)
    : resolvedStartZone;

  const form = useForm<CreateBookingFormValues>({
    resolver: zodResolver(createBookingSchema),
    defaultValues: {
      tripId: item.rawIngestion.tripId,
      type: item.extraction.fields.type,
      title: item.extraction.fields.title,
      confirmationNumber: item.extraction.fields.confirmationNumber ?? "",
      startLocal: item.extraction.fields.startLocal,
      // Pre-filled from lib/iata's resolution when it succeeds, left blank
      // (not defaulted to UTC) when it doesn't — createBookingSchema
      // requires this non-empty (for a non-flight booking; a flight's own
      // schedule is instead derived from details.segments, see
      // lib/schemas/booking.ts), so the form can't be submitted until a
      // human fills in the correct zone.
      ianaZone: resolvedStartZone ?? "",
      endLocal: item.extraction.fields.endLocal ?? "",
      endIanaZone:
        resolvedEndZone && resolvedEndZone !== resolvedStartZone
          ? resolvedEndZone
          : "",
      price: item.extraction.fields.price,
      currency: item.extraction.fields.currency ?? "",
    },
  });

  function onSubmit(values: CreateBookingFormValues) {
    resolveMutation.mutate({ id: item.id, fields: values });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{item.extraction.fields.title}</CardTitle>
        <CardDescription>
          {trip?.name ?? "Unknown trip"} ·{" "}
          {Math.round(item.extraction.confidence * 100)}% confidence
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 md:flex-row">
        {/*
          PRODUCT.md rule 1: the raw input is always kept, right next to the
          extracted fields, so a human can see exactly what the LLM was
          working from and replay the extraction later if the schema changes.
        */}
        <div className="flex w-full flex-col gap-1 rounded-lg border border-dashed border-border bg-muted/30 p-3 md:w-64 md:shrink-0">
          <p className="text-xs font-medium text-muted-foreground uppercase">
            Raw input — {SOURCE_LABEL[item.rawIngestion.source]}
          </p>
          <pre className="max-h-48 overflow-auto text-xs whitespace-pre-wrap">
            {item.rawIngestion.raw}
          </pre>
        </div>

        <Form {...form}>
          <form
            onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
            className="flex flex-1 flex-col gap-3"
          >
            <BookingFormFields form={form} tripTravelers={tripTravelers} />

            {resolveMutation.isError && (
              <p className="text-sm text-destructive">
                {resolveMutation.error.message}
              </p>
            )}
            {rejectMutation.isError && (
              <p className="text-sm text-destructive">
                {rejectMutation.error.message}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => rejectMutation.mutate(item.id)}
                disabled={rejectMutation.isPending || resolveMutation.isPending}
              >
                Discard
              </Button>
              <Button type="submit" disabled={resolveMutation.isPending}>
                {resolveMutation.isPending ? "Creating…" : "Create booking"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
