"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useParams } from "next/navigation";
import { CalendarX, TriangleAlert } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCadencersQuery,
  useTripBookingsQuery,
  useTripQuery,
} from "@/lib/api/queries";
import { NotFoundError } from "@/lib/api/client";
import { dateKey, formatDate, fromLocal } from "@/lib/time";
import { bookingSpanPosition, bookingTypeLabel } from "@/lib/bookings";
import { buildTripDayGrouping } from "@/lib/trip-day-grouping";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { ViolationItem } from "@/components/violations/violation-item";
import {
  SEVERITY_RANK,
  worstSeverity,
} from "@/components/violations/severity-style";
import { DaySection } from "@/components/trips/day-section";
import { TripHero } from "@/components/trips/trip-hero";
import { ImportBookingDialog } from "@/components/trips/import-booking-dialog";
import { NewBookingDialog } from "@/components/trips/new-booking-dialog";
import { BookingTypeIcon } from "@/components/trips/booking-type-icon";
import { BookingDetailSheet } from "@/components/trips/booking-detail-sheet";
import { TripMapLegend } from "@/components/trips/trip-map-legend";
import { TripMiniCalendar } from "@/components/trips/trip-mini-calendar";
import type { MappedBooking } from "@/components/trips/trip-map";
import type { Booking } from "@/lib/api/types";

// Leaflet touches `window` at import time — this must stay a client-only,
// no-SSR dynamic import, never a static one (see trip-map.tsx's own note).
const TripMap = dynamic(
  () => import("@/components/trips/trip-map").then((m) => m.TripMap),
  {
    ssr: false,
    loading: () => <Skeleton className="h-80 w-full rounded-xl" />,
  },
);

export default function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const tripQuery = useTripQuery(id);
  const bookingsQuery = useTripBookingsQuery(id);
  const travelersQuery = useCadencersQuery();

  const isLoading =
    tripQuery.isLoading || bookingsQuery.isLoading || travelersQuery.isLoading;
  const isNotFound = tripQuery.error instanceof NotFoundError;
  const error = isNotFound
    ? null
    : (tripQuery.error ?? bookingsQuery.error ?? travelersQuery.error);

  function retry() {
    void tripQuery.refetch();
    void bookingsQuery.refetch();
    void travelersQuery.refetch();
  }

  if (isLoading) {
    return (
      <>
        <Skeleton className="relative left-1/2 h-[280px] w-screen -translate-x-1/2 sm:h-[320px] lg:h-[360px]" />
        <div className="flex flex-col gap-6 py-6">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-40" />
          </div>
          <div className="flex flex-col gap-4">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-16 w-full rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </>
    );
  }

  if (isNotFound) {
    return (
      <div className="flex flex-col items-center gap-4 py-6">
        <EmptyState
          icon={CalendarX}
          title="Trip not found"
          description="This trip doesn't exist, or you don't have access to it."
        />
        <Link
          href="/trips"
          className="text-sm text-primary-700 underline-offset-4 hover:underline"
        >
          Back to trips
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-6">
        <ErrorState message={error.message} onRetry={retry} />
      </div>
    );
  }

  if (!tripQuery.data) {
    return null;
  }

  const trip = tripQuery.data;
  const bookings = bookingsQuery.data ?? [];
  const travelers = travelersQuery.data ?? [];
  const travelersById = new Map(
    travelers.map((traveler) => [traveler.id, traveler]),
  );
  const tripTravelers = travelers.filter((traveler) =>
    trip.travelerIds.includes(traveler.id),
  );

  // Anchor zone for both the trip's day grid and every booking's day
  // assignment: the trip's own destination zone (trip.ianaZone), never a
  // booking's individual zone. A booking is still DISPLAYED in its own
  // zone (see BookingRow), but which calendar day it belongs to must be
  // judged from one consistent zone — otherwise a booking recorded in a
  // different zone (e.g. an outbound flight's departure airport) can
  // compute a calendar date that never matches any day in the trip's
  // range, and silently vanish from every day's list.
  //
  // Single-assignment map: every violation is placed in exactly ONE bucket,
  // never rendered in two. Without this, a violation whose relatedBookingIds
  // span two days (e.g. a tight connection landing 23:50/departing 00:30, or
  // a violation referencing a multi-night hotel) would render on every day
  // it touches, and a violation referencing both a scheduled and an
  // unscheduled booking would render in both places. The bucket key is
  // either a day's dateKey, "unscheduled", or "trip" (Trip-level issues).
  // Both computations live in lib/trip-day-grouping so the mini calendar
  // below reads the exact same bucketing instead of a second copy of it.
  const { days, bookingsWithSpans, unscheduledBookings, violationsByPlace } =
    buildTripDayGrouping(trip, bookings);

  const bookingDayKeySet = new Set(
    bookingsWithSpans.flatMap(({ spanKeys }) => spanKeys),
  );

  function scrollToDay(dayKeyValue: string) {
    document
      .getElementById(`day-${dayKeyValue}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const orphanViolations = violationsByPlace.get("trip") ?? [];
  const unscheduledViolations = violationsByPlace.get("unscheduled") ?? [];

  // Severity per booking, from ALL of the trip's violations (not just the
  // single-assignment day buckets above) — a map marker should reflect
  // every violation touching that booking, regardless of which day section
  // ends up rendering it.
  const severityByBookingId = new Map(
    bookings
      .map((booking): [string, ReturnType<typeof worstSeverity>] => [
        booking.id,
        worstSeverity(
          trip.violations.filter((v) =>
            v.relatedBookingIds.includes(booking.id),
          ),
        ),
      ])
      .filter(
        (entry): entry is [string, NonNullable<(typeof entry)[1]>] =>
          entry[1] != null,
      ),
  );

  // Never silently drop a booking with no coordinates — it's listed below
  // the map instead of vanishing.
  const mappedBookings: MappedBooking[] = bookings.filter(
    (booking): booking is MappedBooking =>
      booking.lat != null && booking.lng != null,
  );
  const unmappedBookings = bookings.filter(
    (booking) => booking.lat == null || booking.lng == null,
  );
  const severitiesOnMap = [...new Set(severityByBookingId.values())].sort(
    (a, b) => SEVERITY_RANK[a] - SEVERITY_RANK[b],
  );

  return (
    <>
      <TripHero trip={trip} travelers={tripTravelers} />

      <div className="flex flex-col gap-6 py-6">
        <div className="flex justify-end gap-2">
          <NewBookingDialog tripId={trip.id} tripTravelers={tripTravelers} />
          <ImportBookingDialog tripId={trip.id} />
        </div>

        <TripMiniCalendar
          days={days}
          bookingDayKeys={bookingDayKeySet}
          violationsByPlace={violationsByPlace}
          onDayClick={scrollToDay}
        />

        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-muted-foreground">Map</h2>
          {mappedBookings.length > 0 ? (
            <>
              <TripMap
                bookings={mappedBookings}
                severityByBookingId={severityByBookingId}
                className="h-80 w-full rounded-xl"
              />
              <TripMapLegend severitiesPresent={severitiesOnMap} />
            </>
          ) : (
            <p className="rounded-lg px-3 py-2 text-sm text-muted-foreground italic ring-1 ring-border">
              None of this trip&apos;s bookings have coordinates yet.
            </p>
          )}
          {unmappedBookings.length > 0 && (
            <div className="flex flex-col gap-1.5 rounded-lg border border-dashed border-border p-3">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <TriangleAlert className="size-3.5" />
                {unmappedBookings.length} booking
                {unmappedBookings.length === 1 ? "" : "s"} without coordinates —
                not shown on the map:
              </p>
              <ul className="flex flex-col gap-1">
                {unmappedBookings.map((booking) => (
                  <li
                    key={booking.id}
                    className="flex items-center gap-1.5 text-sm"
                  >
                    <BookingTypeIcon
                      type={booking.type}
                      className="size-3.5 shrink-0 text-muted-foreground"
                    />
                    {booking.title}
                    <span className="text-xs text-muted-foreground">
                      ({bookingTypeLabel(booking.type)})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {orphanViolations.length > 0 && (
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-muted-foreground">
              Trip-level issues
            </h2>
            <div className="flex flex-col gap-2">
              {orphanViolations.map((violation, index) => (
                <ViolationItem
                  key={`${violation.ruleId}-${violation.affectedTravelers.join(",")}-${index}`}
                  violation={violation}
                  travelerNames={violation.affectedTravelers.map(
                    (travelerId) =>
                      travelersById.get(travelerId)?.name ?? travelerId,
                  )}
                />
              ))}
            </div>
          </div>
        )}

        {bookings.length === 0 ? (
          <EmptyState
            icon={CalendarX}
            title="Nothing booked yet"
            description="Once flights, lodging, restaurants or activities are added, they'll show up here as a day-by-day timeline."
          />
        ) : (
          <div className="flex flex-col gap-6">
            {days.map((day) => {
              const dayKeyValue = dateKey(day);
              const dayBookings = bookingsWithSpans
                .filter(({ spanKeys }) => spanKeys.includes(dayKeyValue))
                .map(({ booking, spanKeys }) => ({
                  booking,
                  position: bookingSpanPosition(spanKeys, dayKeyValue),
                }))
                .sort(
                  (a, b) =>
                    fromLocal({
                      local: a.booking.startLocal,
                      ianaZone: a.booking.ianaZone,
                    }).toMillis() -
                    fromLocal({
                      local: b.booking.startLocal,
                      ianaZone: b.booking.ianaZone,
                    }).toMillis(),
                );
              const dayViolations = violationsByPlace.get(dayKeyValue) ?? [];

              return (
                <div
                  key={dayKeyValue}
                  id={`day-${dayKeyValue}`}
                  className="scroll-mt-20"
                >
                  <DaySection
                    title={formatDate(day)}
                    bookings={dayBookings}
                    violations={dayViolations}
                    travelersById={travelersById}
                    onBookingClick={setSelectedBooking}
                  />
                </div>
              );
            })}
          </div>
        )}

        {unscheduledBookings.length > 0 && (
          <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border p-3">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TriangleAlert className="size-3.5" />
              These bookings fall outside the trip&apos;s dates and could not be
              placed on a specific day.
            </p>
            <DaySection
              title="Unscheduled"
              bookings={unscheduledBookings.map((booking) => ({
                booking,
                position: "single" as const,
              }))}
              violations={unscheduledViolations}
              travelersById={travelersById}
              onBookingClick={setSelectedBooking}
            />
          </div>
        )}
      </div>

      <BookingDetailSheet
        booking={selectedBooking}
        trip={trip}
        open={selectedBooking != null}
        onOpenChange={(open) => {
          if (!open) setSelectedBooking(null);
        }}
      />
    </>
  );
}
