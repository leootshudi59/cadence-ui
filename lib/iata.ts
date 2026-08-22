// TODO: replace with a real IATA/GPS resolution service once Phase 6's
// ingestion pipeline is real. Hardcoded for the mock-data phase only.
//
// PRODUCT.md rule 2: the LLM extracts IATA codes and LOCAL wall-clock
// times, deliberately never a timezone — this module, not the LLM, resolves
// the actual IANA zone. An unresolvable code must surface as "unresolved"
// in the review UI, never silently default to UTC. Also backs the flight
// detail feature's per-airport name/city auto-fill (lib/flight-details.ts).

export interface AirportInfo {
  name: string;
  city: string;
  ianaZone: string;
}

const AIRPORTS: Record<string, AirportInfo> = {
  CDG: {
    name: "Paris Charles de Gaulle",
    city: "Paris",
    ianaZone: "Europe/Paris",
  },
  ORY: { name: "Paris Orly", city: "Paris", ianaZone: "Europe/Paris" },
  HEL: {
    name: "Helsinki-Vantaa",
    city: "Helsinki",
    ianaZone: "Europe/Helsinki",
  },
  NRT: { name: "Tokyo Narita", city: "Tokyo", ianaZone: "Asia/Tokyo" },
  HND: { name: "Tokyo Haneda", city: "Tokyo", ianaZone: "Asia/Tokyo" },
  KIX: { name: "Osaka Kansai", city: "Osaka", ianaZone: "Asia/Tokyo" },
  LIS: {
    name: "Lisbon Humberto Delgado",
    city: "Lisbon",
    ianaZone: "Europe/Lisbon",
  },
  BCN: {
    name: "Barcelona-El Prat",
    city: "Barcelona",
    ianaZone: "Europe/Madrid",
  },
  MAD: { name: "Madrid-Barajas", city: "Madrid", ianaZone: "Europe/Madrid" },
  JFK: { name: "New York JFK", city: "New York", ianaZone: "America/New_York" },
  LHR: { name: "London Heathrow", city: "London", ianaZone: "Europe/London" },
  FCO: { name: "Rome Fiumicino", city: "Rome", ianaZone: "Europe/Rome" },
  AMS: {
    name: "Amsterdam Schiphol",
    city: "Amsterdam",
    ianaZone: "Europe/Amsterdam",
  },
};

/** Resolves an IATA airport code to its IANA zone, or null when unknown. */
export function resolveIataZone(iataCode: string | undefined): string | null {
  if (!iataCode) {
    return null;
  }
  return AIRPORTS[iataCode.toUpperCase()]?.ianaZone ?? null;
}

/**
 * Full airport metadata for a code, or null when unknown — used to auto-fill
 * a flight segment's departure/arrival endpoint (name, city, zone) from just
 * an IATA code. Always left editable/correctable afterwards, same rule as
 * resolveIataZone above: never silently trusted, never defaulted.
 */
export function lookupAirport(
  iataCode: string | undefined,
): AirportInfo | null {
  if (!iataCode) {
    return null;
  }
  return AIRPORTS[iataCode.toUpperCase()] ?? null;
}

const AIRLINES: Record<string, string> = {
  AF: "Air France",
  FR: "Ryanair",
  LH: "Lufthansa",
  AY: "Finnair",
  TP: "TAP Air Portugal",
  VY: "Vueling",
  BA: "British Airways",
  KL: "KLM",
  IB: "Iberia",
  AZ: "ITA Airways",
};

/** Full airline name for a marketing/operating carrier IATA code, or null when unknown. */
export function lookupAirlineName(
  carrierCode: string | undefined,
): string | null {
  if (!carrierCode) {
    return null;
  }
  return AIRLINES[carrierCode.toUpperCase()] ?? null;
}
