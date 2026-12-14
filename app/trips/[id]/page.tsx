"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarX, TriangleAlert } from "lucide-react";
import { useAuth } from "@/components/auth/use-auth";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/http/errors";
import {
  worstSeverity,
  type BookingView,
  type ViolationSeverity,
} from "@/lib/api/http/adapters/booking";
import { UNKNOWN_TRAVELER_NAME } from "@/lib/api/http/adapters/trip";
import {
  useBookingsQuery,
  useDeleteBookingMutation,
  useTripViolationsQuery,
} from "@/lib/api/http/bookings";
import { useBootstrap, useTravelersQuery } from "@/lib/api/http/profile";
import {
  isValidTripId,
  useDeleteTripMutation,
  useTripParticipantsQuery,
  useTripQuery,
} from "@/lib/api/http/trips";
import { bookingSpanPosition, bookingTypeLabel } from "@/lib/bookings";
import { buildTripDayGrouping } from "@/lib/trip-day-grouping";
import { dateKey, formatDate, fromLocal } from "@/lib/time";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { ViolationItem } from "@/components/violations/violation-item";
import { SEVERITY_RANK } from "@/components/violations/severity-style";
import { DaySection } from "@/components/trips/day-section";
import { TripHero } from "@/components/trips/trip-hero";
import { DeleteTripDialog } from "@/components/trips/delete-trip-dialog";
import { NewBookingDialog } from "@/components/trips/new-booking-dialog";
import { BookingFormDialog } from "@/components/bookings/booking-form-dialog";
import { DeleteBookingDialog } from "@/components/trips/delete-booking-dialog";
import { BookingTypeIcon } from "@/components/trips/booking-type-icon";
import { BookingDetailSheet } from "@/components/trips/booking-detail-sheet";
import { TripMapLegend } from "@/components/trips/trip-map-legend";
import { TripMiniCalendar } from "@/components/trips/trip-mini-calendar";
import type { MappedBooking } from "@/components/trips/trip-map";

// Leaflet touches `window` at import time — this must stay a client-only,
// no-SSR dynamic import, never a static one (see trip-map.tsx's own note).
const TripMap = dynamic(
  () => import("@/components/trips/trip-map").then((m) => m.TripMap),
  {
    ssr: false,
    loading: () => <Skeleton className="h-80 w-full rounded-xl" />,
  },
);

function PageSkeleton() {
  return (
    <>
      <Skeleton className="relative left-1/2 h-[280px] w-screen -translate-x-1/2 sm:h-[320px] lg:h-[360px]" />
      <div className="flex flex-col gap-6 py-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
    </>
  );
}

// A REAL trip: the hero, its bookings as a day-by-day timeline, the mini
// calendar, the map, and the alerts the API computed for it, each placed in
// exactly one spot (lib/trip-day-grouping.ts). Nothing from the mocks.
export default function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const tripQuery = useTripQuery(id);
  const travelersQuery = useTravelersQuery();
  const participantsQuery = useTripParticipantsQuery(id, travelersQuery.data);
  const bookingsQuery = useBookingsQuery(id);
  const violationsQuery = useTripViolationsQuery(id);
  const bootstrap = useBootstrap();
  const deleteMutation = useDeleteTripMutation();
  const deleteBooking = useDeleteBookingMutation(id);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<BookingView | null>(null);
  const [deleting, setDeleting] = useState<BookingView | null>(null);

  // Once deleted, leave: the deleted trip's own queries now answer 404, which
  // must never flash on screen while the navigation completes.
  const deleted = deleteMutation.isSuccess;
  useEffect(() => {
    if (deleted) router.replace("/trips");
  }, [deleted, router]);

  if (deleted) {
    return (
      <div data-trip-state="deleted">
        <PageSkeleton />
      </div>
    );
  }

  // An id that is not a UUID cannot be a trip (the query is off): not found.
  const isNotFound =
    !isValidTripId(id) ||
    (tripQuery.error instanceof ApiError &&
      tripQuery.error.kind === "not_found");

  if (isNotFound) {
    return (
      <div
        className="flex flex-col items-center gap-4 py-6"
        data-trip-state="not-found"
      >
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

  if (tripQuery.isError) {
    return (
      <div className="py-6" data-trip-state="error">
        <ErrorState
          message="We could not load this trip. Try again in a moment."
          onRetry={() => void tripQuery.refetch()}
        />
      </div>
    );
  }

  if (!tripQuery.data) {
    return (
      <div data-trip-state="loading">
        <PageSkeleton />
      </div>
    );
  }

  const trip = tripQuery.data;
  const participants = participantsQuery.participants;
  const bookings = bookingsQuery.data ?? [];
  const violations = violationsQuery.data ?? [];

  // Only the owner can delete the trip; the plan (bookings) can be changed by
  // the owner or by an ACCEPTED participant who is an owner/editor: offer the
  // buttons only to them (the database enforces the same).
  const isOwner = user !== null && trip.ownerId === user.id;
  const ownTravelerId =
    bootstrap.status === "complete" ? bootstrap.ownTraveler.id : null;
  const canEditPlan =
    isOwner ||
    (ownTravelerId !== null &&
      (participants ?? []).some(
        (p) =>
          p.id === ownTravelerId &&
          p.inviteStatus === "accepted" &&
          (p.role === "owner" || p.role === "editor"),
      ));

  const travelerNames = new Map(
    (participants ?? []).map((p) => [p.id, p.name] as const),
  );
  const namesFor = (ids: readonly string[]) =>
    ids.map(
      (travelerId) => travelerNames.get(travelerId) ?? UNKNOWN_TRAVELER_NAME,
    );

  // One grouping feeds the timeline, the mini calendar and the alerts, so
  // none of them can disagree about which day a booking or an alert is on.
  const { days, bookingsWithSpans, unscheduledBookings, violationsByPlace } =
    buildTripDayGrouping(trip, bookings, violations);
  const bookingDayKeySet = new Set(
    bookingsWithSpans.flatMap(({ spanKeys }) => spanKeys),
  );
  const tripLevel = violationsByPlace.get("trip") ?? [];
  const unscheduledViolations = violationsByPlace.get("unscheduled") ?? [];

  // Severity per booking, from ALL the trip's violations: a map marker
  // reflects every alert touching that booking, wherever it is displayed.
  const severityByBookingId = new Map<string, ViolationSeverity>();
  for (const booking of bookings) {
    const worst = worstSeverity(
      violations.filter((v) => v.relatedBookingIds.includes(booking.id)),
    );
    if (worst) severityByBookingId.set(booking.id, worst);
  }

  // Only bookings with REAL coordinates are plotted. The API returns none
  // today, so every booking is listed below the map instead: never dropped,
  // never given invented coordinates.
  const mappedBookings: MappedBooking[] = bookings.flatMap((booking) =>
    booking.coordinates
      ? [
          {
            id: booking.id,
            type: booking.type,
            title: booking.title,
            lat: booking.coordinates.lat,
            lng: booking.coordinates.lng,
          },
        ]
      : [],
  );
  const unmappedBookings = bookings.filter(
    (booking) => booking.coordinates === null,
  );
  const severitiesOnMap = [...new Set(severityByBookingId.values())].sort(
    (a, b) => SEVERITY_RANK[a] - SEVERITY_RANK[b],
  );

  const selectedBooking =
    bookings.find((booking) => booking.id === selectedId) ?? null;

  function scrollToDay(dayKeyValue: string) {
    document
      .getElementById(`day-${dayKeyValue}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div data-trip-state="ready">
      <TripHero
        trip={trip}
        participants={
          participantsQuery.isError ? [] : participantsQuery.participants
        }
        violations={violationsQuery.data}
        violationsUnavailable={violationsQuery.isError}
      />

      <div className="flex flex-col gap-6 py-6">
        {participantsQuery.isError && (
          <p role="status" className="text-sm text-muted-foreground">
            The participants could not be loaded.
          </p>
        )}

        {(canEditPlan || isOwner) && (
          <div className="flex flex-wrap justify-end gap-2">
            {canEditPlan && (
              <NewBookingDialog
                tripId={trip.id}
                participants={participants ?? []}
              />
            )}
            {isOwner && (
              <DeleteTripDialog
                title={trip.title}
                onDelete={() => deleteMutation.mutateAsync(trip.id)}
              />
            )}
          </div>
        )}

        {violationsQuery.isError && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground"
          >
            The alerts could not be loaded.
            <button
              type="button"
              className="text-primary-700 underline-offset-4 hover:underline"
              onClick={() => void violationsQuery.refetch()}
            >
              Retry
            </button>
          </div>
        )}

        {bookingsQuery.isError ? (
          <div data-trip-section="bookings-error">
            <ErrorState
              message="We could not load this trip's bookings. Try again in a moment."
              onRetry={() => void bookingsQuery.refetch()}
            />
          </div>
        ) : bookingsQuery.isPending ? (
          <div
            className="flex flex-col gap-4"
            data-trip-section="bookings-loading"
          >
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-16 w-full rounded-lg" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div data-trip-section="mini-calendar">
              <TripMiniCalendar
                days={days}
                bookingDayKeys={bookingDayKeySet}
                violationsByPlace={violationsByPlace}
                onDayClick={scrollToDay}
              />
            </div>

            <div className="flex flex-col gap-2" data-trip-section="map">
              <h2 className="text-sm font-semibold text-muted-foreground">
                Map
              </h2>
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
                  None of this trip&apos;s bookings have coordinates yet: the
                  API does not return them, so there is nothing to plot.
                </p>
              )}
              {unmappedBookings.length > 0 && (
                <div className="flex flex-col gap-1.5 rounded-lg border border-dashed border-border p-3">
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <TriangleAlert className="size-3.5" />
                    {unmappedBookings.length} booking
                    {unmappedBookings.length === 1 ? "" : "s"} without
                    coordinates — not shown on the map:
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

            {tripLevel.length > 0 && (
              <div
                className="flex flex-col gap-2"
                data-trip-section="trip-level"
              >
                <h2 className="text-sm font-semibold text-muted-foreground">
                  Trip-level issues
                </h2>
                <div className="flex flex-col gap-2">
                  {tripLevel.map((violation, index) => (
                    <ViolationItem
                      key={`${violation.ruleId}-${violation.affectedTravelers.join(",")}-${index}`}
                      violation={violation}
                      travelerNames={namesFor(violation.affectedTravelers)}
                    />
                  ))}
                </div>
              </div>
            )}

            {bookings.length === 0 ? (
              <div data-trip-section="timeline-empty">
                <EmptyState
                  icon={CalendarX}
                  title="Nothing booked yet"
                  description="Once flights, lodging, restaurants or activities are added, they'll show up here as a day-by-day timeline."
                />
              </div>
            ) : (
              <div className="flex flex-col gap-6" data-trip-section="timeline">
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
                  const dayViolations =
                    violationsByPlace.get(dayKeyValue) ?? [];

                  return (
                    <div
                      key={dayKeyValue}
                      id={`day-${dayKeyValue}`}
                      data-day-key={dayKeyValue}
                      className="scroll-mt-20"
                    >
                      <DaySection
                        title={formatDate(day)}
                        bookings={dayBookings}
                        violations={dayViolations}
                        travelerNames={travelerNames}
                        onBookingClick={(booking) => setSelectedId(booking.id)}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {(unscheduledBookings.length > 0 ||
              unscheduledViolations.length > 0) && (
              <div
                className="flex flex-col gap-2 rounded-lg border border-dashed border-border p-3"
                data-trip-section="unscheduled"
              >
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <TriangleAlert className="size-3.5" />
                  These bookings fall outside the trip&apos;s dates and could
                  not be placed on a specific day.
                </p>
                <DaySection
                  title="Unscheduled"
                  bookings={unscheduledBookings.map((booking) => ({
                    booking,
                    position: "single" as const,
                  }))}
                  violations={unscheduledViolations}
                  travelerNames={travelerNames}
                  onBookingClick={(booking) => setSelectedId(booking.id)}
                />
              </div>
            )}
          </>
        )}
      </div>

      <BookingDetailSheet
        tripId={trip.id}
        booking={selectedBooking}
        travelerNames={travelerNames}
        canEdit={canEditPlan}
        open={selectedBooking !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        onEdit={(booking) => {
          setSelectedId(null);
          setEditing(booking);
        }}
        onDelete={(booking) => {
          setSelectedId(null);
          setDeleting(booking);
        }}
      />

      <BookingFormDialog
        mode="edit"
        tripId={trip.id}
        participants={participants ?? []}
        booking={editing}
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      />

      <DeleteBookingDialog
        title={deleting?.title ?? ""}
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        onDelete={() =>
          deleting ? deleteBooking.mutateAsync(deleting.id) : Promise.resolve()
        }
      />
    </div>
  );
}
