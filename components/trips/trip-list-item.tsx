"use client";

import type { TravelerDto, TripView } from "@/lib/api/http/adapters/trip";
import { useTripParticipantsQuery } from "@/lib/api/http/trips";
import { TripCard } from "./trip-card";

/**
 * One card of the list, with its participants. The list endpoint carries none,
 * so each card reads its own trip's participants (one request per trip: a
 * known cost of the current API, see CADENCE.md step 49).
 */
export function TripListItem({
  trip,
  travelers,
}: {
  trip: TripView;
  /** The travelers the account controls, for names; undefined while loading. */
  travelers: readonly TravelerDto[] | undefined;
}) {
  const { participants, isError } = useTripParticipantsQuery(
    trip.id,
    travelers,
  );
  return (
    <TripCard
      trip={trip}
      participants={participants}
      participantsUnavailable={isError}
    />
  );
}
