"use client";

import { Plane } from "lucide-react";
import { useTravelersQuery } from "@/lib/api/http/profile";
import { useTripsQuery } from "@/lib/api/http/trips";
import { TripCardSkeleton } from "@/components/trips/trip-card";
import { TripListItem } from "@/components/trips/trip-list-item";
import { NewTripDialog } from "@/components/trips/new-trip-dialog";
import { TripSearchBar } from "@/components/trips/trip-search-bar";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";

// The first screen on the REAL API: the trips visible to the signed-in user.
// (The calendar, expenses... still read the mocks; nothing here does.)
export default function TripsPage() {
  const tripsQuery = useTripsQuery();
  // Names for the participants' avatars; already loaded by the profile gate.
  const travelersQuery = useTravelersQuery();

  return (
    <div className="flex flex-col gap-6 py-6">
      <h1 className="text-2xl font-semibold">Trips</h1>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <TripSearchBar className="flex-1" />
        <NewTripDialog />
      </div>

      {tripsQuery.isPending && (
        <div
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          data-trips-state="loading"
        >
          {Array.from({ length: 3 }, (_, i) => (
            <TripCardSkeleton key={i} />
          ))}
        </div>
      )}

      {tripsQuery.isError && (
        <div data-trips-state="error">
          <ErrorState
            message="We could not load your trips. Try again in a moment."
            onRetry={() => void tripsQuery.refetch()}
          />
        </div>
      )}

      {tripsQuery.data &&
        (tripsQuery.data.length === 0 ? (
          <div data-trips-state="empty">
            <EmptyState
              icon={Plane}
              title="No trips yet"
              description="Trips you create will show up here, aggregating every booking into one verified itinerary."
            />
          </div>
        ) : (
          <div
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            data-trips-state="list"
          >
            {tripsQuery.data.map((trip) => (
              <TripListItem
                key={trip.id}
                trip={trip}
                travelers={travelersQuery.data}
              />
            ))}
          </div>
        ))}
    </div>
  );
}
