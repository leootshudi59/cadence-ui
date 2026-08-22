// TODO: replace with a real geocoding call (Google Places autocomplete,
// storing only `place_id` per PRODUCT.md's places architecture) once
// Phase 1 lands. Hardcoded for the mock-data phase only.
//
// A trip's ianaZone drives every downstream screen (day grouping, the
// calendar, document expiry margins) — resolving it from a name the user
// typed, rather than defaulting to UTC when it's unknown, is the same
// "never guess a zone" rule PRODUCT.md applies to booking IATA codes.

const DESTINATION_TIMEZONES: Record<string, string> = {
  tokyo: "Asia/Tokyo",
  "tokyo, japan": "Asia/Tokyo",
  kyoto: "Asia/Tokyo",
  "kyoto, japan": "Asia/Tokyo",
  osaka: "Asia/Tokyo",
  "osaka, japan": "Asia/Tokyo",
  lisbon: "Europe/Lisbon",
  "lisbon, portugal": "Europe/Lisbon",
  reykjavik: "Atlantic/Reykjavik",
  "reykjavik, iceland": "Atlantic/Reykjavik",
  barcelona: "Europe/Madrid",
  "barcelona, spain": "Europe/Madrid",
  madrid: "Europe/Madrid",
  "madrid, spain": "Europe/Madrid",
  paris: "Europe/Paris",
  "paris, france": "Europe/Paris",
  london: "Europe/London",
  "london, united kingdom": "Europe/London",
  "london, uk": "Europe/London",
  rome: "Europe/Rome",
  "rome, italy": "Europe/Rome",
  amsterdam: "Europe/Amsterdam",
  "amsterdam, netherlands": "Europe/Amsterdam",
  helsinki: "Europe/Helsinki",
  "helsinki, finland": "Europe/Helsinki",
  "new york": "America/New_York",
  "new york, usa": "America/New_York",
  "new york, united states": "America/New_York",
};

/**
 * Resolves a destination's IANA zone from its name. Returns null when the
 * destination isn't in the lookup — callers must refuse to create the trip
 * rather than fall back to UTC (see lib/schemas/trip.ts).
 */
export function resolveDestinationZone(destination: string): string | null {
  const key = destination.trim().toLowerCase();
  return DESTINATION_TIMEZONES[key] ?? null;
}
