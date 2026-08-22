"use client";

import { useState } from "react";
import { Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCadencersQuery,
  useTravelerProfilesQuery,
  useTripsQuery,
} from "@/lib/api/queries";
import { aggregateGroupConstraints } from "@/lib/travelers";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { TripPicker } from "@/components/common/trip-picker";
import { CadencerSearch } from "@/components/cadencers/cadencer-search";
import { CadencerProfileCard } from "@/components/cadencers/cadencer-profile-card";
import { GroupConstraintsCard } from "@/components/cadencers/group-constraints-card";

export default function CadencersPage() {
  const cadencersQuery = useCadencersQuery();
  const profilesQuery = useTravelerProfilesQuery();
  const tripsQuery = useTripsQuery();
  const [selectedTripId, setSelectedTripId] = useState<string | undefined>(
    undefined,
  );

  const isLoading =
    cadencersQuery.isLoading || profilesQuery.isLoading || tripsQuery.isLoading;
  const error = cadencersQuery.error ?? profilesQuery.error ?? tripsQuery.error;

  function retry() {
    void cadencersQuery.refetch();
    void profilesQuery.refetch();
    void tripsQuery.refetch();
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 py-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-xl" />
          ))}
        </div>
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

  const cadencers = cadencersQuery.data ?? [];
  const profiles = profilesQuery.data ?? [];
  const trips = tripsQuery.data ?? [];
  const profilesByPersonId = new Map(
    profiles.map((profile) => [profile.travelerId, profile]),
  );

  const selectedTrip = trips.find((trip) => trip.id === selectedTripId);
  const tripCadencers = selectedTrip
    ? cadencers.filter((person) => selectedTrip.travelerIds.includes(person.id))
    : [];
  const tripProfiles = tripCadencers
    .map((person) => profilesByPersonId.get(person.id))
    .filter((profile) => profile !== undefined);
  const missingProfileNames = tripCadencers
    .filter((person) => !profilesByPersonId.has(person.id))
    .map((person) => person.name);

  return (
    <div className="flex flex-col gap-6 py-6">
      <div>
        <h1 className="text-2xl font-semibold">Cadencers</h1>
        <p className="text-sm text-muted-foreground">
          The people in your circle — separate from any one trip. Add someone by
          their exact handle below.
        </p>
      </div>

      <CadencerSearch />

      {cadencers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Cadencers yet"
          description="Search for someone by their exact handle above to send a request."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cadencers.map((person) => (
              <CadencerProfileCard
                key={person.id}
                person={person}
                profile={profilesByPersonId.get(person.id)}
              />
            ))}
          </div>

          <div className="flex flex-col gap-3 border-t border-border pt-6">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-semibold">
                Group constraints on a trip
              </h2>
              <TripPicker
                trips={trips}
                selectedTripId={selectedTripId}
                onSelect={setSelectedTripId}
              />
            </div>

            {!selectedTrip ? (
              <p className="text-sm text-muted-foreground">
                Select a trip to see the group&apos;s aggregated constraints.
              </p>
            ) : tripProfiles.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No profiles to aggregate"
                description="None of this trip's travelers have a constraint profile on file yet."
              />
            ) : (
              <GroupConstraintsCard
                constraints={aggregateGroupConstraints(tripProfiles)}
                missingProfileNames={missingProfileNames}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
