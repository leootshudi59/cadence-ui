"use client";

import { Plane } from "lucide-react";
import { useCadencersQuery, useTripsQuery } from "@/lib/api/queries";
import { TripCard, TripCardSkeleton } from "@/components/trips/trip-card";
import { NewTripDialog } from "@/components/trips/new-trip-dialog";
import { TripSearchBar } from "@/components/trips/trip-search-bar";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";

export default function TripsPage() {
  const tripsQuery = useTripsQuery();
  const travelersQuery = useCadencersQuery();

  const isLoading = tripsQuery.isLoading || travelersQuery.isLoading;
  const error = tripsQuery.error ?? travelersQuery.error;

  function retry() {
    void tripsQuery.refetch();
    void travelersQuery.refetch();
  }

  return (
    <div className="flex flex-col gap-6 py-6">
      <h1 className="text-2xl font-semibold">Trips</h1>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <TripSearchBar className="flex-1" />
        <NewTripDialog />
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <TripCardSkeleton key={i} />
          ))}
        </div>
      )}

      {!isLoading && error && (
        <ErrorState message={error.message} onRetry={retry} />
      )}

      {!isLoading && !error && tripsQuery.data && (
        <>
          {tripsQuery.data.length === 0 ? (
            <EmptyState
              icon={Plane}
              title="No trips yet"
              description="Trips you create will show up here, aggregating every booking into one verified itinerary."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tripsQuery.data.map((trip) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  travelers={(travelersQuery.data ?? []).filter((traveler) =>
                    trip.travelerIds.includes(traveler.id),
                  )}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
