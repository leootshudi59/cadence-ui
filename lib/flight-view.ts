import type { Duration } from "luxon";
import type {
  FlightCheckInStatus,
  FlightLegView,
} from "@/lib/api/http/adapters/booking";
import { durationBetween, fromLocal } from "@/lib/time";

export const CHECK_IN_STATUS_LABEL: Record<FlightCheckInStatus, string> = {
  "not-checked-in": "Not checked in",
  "checked-in": "Checked in",
};

/**
 * The layover between two consecutive legs, from the first leg's arrival to
 * the second leg's departure, each already in its own airport's zone (the API
 * resolved them), so it never assumes the two are in the same place.
 */
export function layoverBetweenLegs(
  arriving: FlightLegView,
  departing: FlightLegView,
): Duration {
  return durationBetween(
    fromLocal({
      local: arriving.arrival.local,
      ianaZone: arriving.arrival.ianaZone,
    }),
    fromLocal({
      local: departing.departure.local,
      ianaZone: departing.departure.ianaZone,
    }),
  );
}
