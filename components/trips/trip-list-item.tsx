"use client";

import type { TripView } from "@/lib/api/http/adapters/trip";
import { useTripViolationsQuery } from "@/lib/api/http/bookings";
import { TripCard } from "./trip-card";

/**
 * One card of the list. Its participants come with the trip (the list
 * response embeds them); its alerts are read per trip (one request each: a
 * batch route is next step 77 in CADENCE.md).
 */
export function TripListItem({ trip }: { trip: TripView }) {
  const violationsQuery = useTripViolationsQuery(trip.id);
  return (
    <TripCard
      trip={trip}
      violations={violationsQuery.data}
      violationsUnavailable={violationsQuery.isError}
    />
  );
}
