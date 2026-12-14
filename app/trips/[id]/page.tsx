"use client";

import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { useEffect } from "react";
import { CalendarX } from "lucide-react";
import { useAuth } from "@/components/auth/use-auth";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/http/errors";
import { useTravelersQuery } from "@/lib/api/http/profile";
import {
  isValidTripId,
  useDeleteTripMutation,
  useTripParticipantsQuery,
  useTripQuery,
} from "@/lib/api/http/trips";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { TripHero } from "@/components/trips/trip-hero";
import { DeleteTripDialog } from "@/components/trips/delete-trip-dialog";
import { TripBookingsPlaceholder } from "@/components/trips/trip-bookings-placeholder";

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

// A REAL trip, header only (hero, participants, delete). The calendar, map,
// timeline and alerts show an explicit empty state until bookings are on the
// real API (F2b): nothing from the mocks is ever shown for a real trip.
export default function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const tripQuery = useTripQuery(id);
  const travelersQuery = useTravelersQuery();
  const participantsQuery = useTripParticipantsQuery(id, travelersQuery.data);
  const deleteMutation = useDeleteTripMutation();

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
  // Only the owner can delete (the database enforces it): offer the button
  // only to them.
  const isOwner = user !== null && trip.ownerId === user.id;

  return (
    <div data-trip-state="ready">
      <TripHero
        trip={trip}
        participants={
          participantsQuery.isError ? [] : participantsQuery.participants
        }
      />

      <div className="flex flex-col gap-6 py-6">
        {participantsQuery.isError && (
          <p role="status" className="text-sm text-muted-foreground">
            The participants could not be loaded.
          </p>
        )}

        {isOwner && (
          <div className="flex justify-end gap-2">
            <DeleteTripDialog
              title={trip.title}
              onDelete={() => deleteMutation.mutateAsync(trip.id)}
            />
          </div>
        )}

        <TripBookingsPlaceholder />
      </div>
    </div>
  );
}
