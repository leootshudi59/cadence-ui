"use client";

import type { TravelerDto, TripView } from "@/lib/api/http/adapters/trip";
import { useTripViolationsQuery } from "@/lib/api/http/bookings";
import { useTripParticipantsQuery } from "@/lib/api/http/trips";
import { TripCard } from "./trip-card";

/**
 * One card of the list, with its participants and its alerts. The list
 * endpoint carries neither, so each card reads its own trip's participants
 * and violations (two requests per trip: a known cost of the current API, a
 * batch route is next step 77 in CADENCE.md).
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
  const violationsQuery = useTripViolationsQuery(trip.id);
  return (
    <TripCard
      trip={trip}
      participants={participants}
      participantsUnavailable={isError}
      violations={violationsQuery.data}
      violationsUnavailable={violationsQuery.isError}
    />
  );
}
