// TEMPORARY: hand-copied until cadence-api has real routes and an OpenAPI
// document to generate from. Once that lands, this file and mocks.ts are
// the only two files that should need to change — components must only
// ever import types and data from lib/api, never declare their own inline
// interfaces or fake objects.

import { z } from "zod";

/**
 * A person — maps to PRODUCT.md's `profiles` table. Deliberately neutral:
 * this is the API-contract entity, not a branding choice. "Cadencer" (my
 * circle, global, persists across trips) and "Traveler" (this trip's
 * participants, scoped to one trip) are both UI labels for a Person; the
 * type itself carries no opinion about either. See CADENCE.md step 20 for
 * the naming decision this codifies.
 */
export interface Person {
  id: string;
  name: string;
  /**
   * Unique, lowercase, no leading "@" (the UI adds it on display).
   *
   * PRIVACY: search matches an EXACT handle only. No partial match, no
   * fuzzy listing, no "people you may know". A public app that lets anyone
   * enumerate its users is a data leak — this constraint must survive the
   * rewrite to a real API, not just live in this comment.
   */
  handle: string;
  /**
   * Local calendar date the passport expires (no timezone — a document
   * expiry is a date, not an instant). Feeds Family C document rules.
   */
  passportExpiry?: string;
}

/**
 * A Zod mirror of Person, used only where a Person is embedded inside a
 * Zod-validated payload (FlightTravelerDetails below) — every other use of
 * Person in this file stays a plain interface, matching the rest of this
 * file's convention.
 */
const personSchema = z.object({
  id: z.string(),
  name: z.string(),
  handle: z.string(),
  passportExpiry: z.string().optional(),
});

export type ConnectionRequestStatus =
  "pending" | "accepted" | "declined" | "cancelled";

/**
 * A Cadencer (friend) request between two Persons — PRODUCT.md's implicit
 * `profiles`-to-`profiles` connection, not yet an explicit table in the
 * source spec. `fromPerson`/`toPerson` are embedded (not just ids), same
 * convention as ReviewQueueItem embedding its RawIngestion/ExtractionResult
 * below — the inbox and the search result card both need the other side's
 * name/handle without a second lookup.
 */
export interface ConnectionRequest {
  id: string;
  fromPerson: Person;
  toPerson: Person;
  status: ConnectionRequestStatus;
  /** ISO instant the request was sent. */
  createdAt: string;
}

/**
 * Per-traveler human constraints (PRODUCT.md feature 3). Never inlined into
 * Traveler itself — a profile can be missing (unfilled) while the traveler
 * still exists, which the Travelers screen must render as a visible gap,
 * not a silently-absent row.
 */
// The `| undefined` unions on the optional fields below (not just `?`)
// match Booking's own convention (see CreateBookingInput's comment) — the
// profile dialog builds this object from RHF state, where "not set" is an
// explicit `undefined` rather than an absent key, and exactOptionalPropertyTypes
// treats the two differently.
export interface TravelerProfile {
  travelerId: string;
  /** Group aggregation mode: MIN (most restrictive). Absent = no known limit. */
  maxWalkKmPerDay?: number | undefined;
  /** Group aggregation mode: ANY. */
  wheelchair: boolean;
  /**
   * "HH:mm" local wall-clock preference — a recurring daily preference, not
   * a specific instant, so it deliberately carries no timezone or date.
   * Group aggregation mode: MAX (respect whoever needs the latest wake-up).
   */
  earliestWakeTime?: string | undefined;
  /** Group aggregation mode: MAX (respect whoever needs the longest break). */
  afternoonBreakMinutes?: number | undefined;
  /** e.g. "vegetarian", "vegan", "halal" — OSM diet:* tag vocabulary. */
  dietary: string[];
  allergies: string[];
  /** Only present when the traveler is a minor. */
  childAge?: number | undefined;
}

// The `| undefined` unions (not just `?`) match CreateBookingInput's
// convention (see below): the profile form builds these fields from RHF
// state, where "not set" is an explicit `undefined`, not an absent key —
// exactOptionalPropertyTypes treats the two differently.
//
// NOTE (GDPR, PRODUCT.md): every field here is health/mobility data, a
// sensitive category under the GDPR. In the real system this input maps to
// a dedicated `traveler_health`/`traveler_dietary` table with its own RLS
// policies, separate from the general trip-sharing policy — never just a
// column on the general profile/trip tables. See CADENCE.md's document-vault
// plan for the same separation applied to travel documents.
export interface CreateTravelerProfileInput {
  travelerId: string;
  maxWalkKmPerDay?: number | undefined;
  wheelchair: boolean;
  earliestWakeTime?: string | undefined;
  afternoonBreakMinutes?: number | undefined;
  dietary: string[];
  allergies: string[];
  childAge?: number | undefined;
}

/**
 * A profile is keyed by `travelerId` alone (no separate profile id) — update
 * replaces whatever is on file for that traveler, so the input shape is
 * identical to creation.
 */
export type UpdateTravelerProfileInput = CreateTravelerProfileInput;

/** Copied verbatim from PRODUCT.md feature 4's document type list. */
export type DocumentType =
  | "passport"
  | "id-card"
  | "visa"
  | "ehic"
  | "insurance"
  | "licence"
  | "vaccination-record";

/**
 * A vault document (PRODUCT.md feature 4). Deliberately has NO field for the
 * document number, not even encrypted ciphertext — client-side AES-GCM
 * encryption means only the browser holding the user's passphrase can ever
 * derive the key, so this app's data layer must be built as if the number
 * can never be decrypted here. `numberEncrypted` only confirms the vault has
 * one on file; the UI shows a lock indicator in its place, always.
 */
export interface TravelDocument {
  id: string;
  type: DocumentType;
  /** Traveler id — the document's owner. */
  holderId: string;
  /** ISO 3166-1 alpha-2, e.g. "FR". */
  issuingCountry: string;
  /** Local calendar date, no timezone — an expiry is a date, not an instant. */
  expiryDate: string;
  numberEncrypted: boolean;
}

export interface ExpenseShare {
  travelerId: string;
  /** This traveler's portion, in the expense's own currency (not amountBase). */
  amount: number;
}

/**
 * PRODUCT.md feature 5: plan and money fused. `fxRate`/`amountBase` are
 * frozen at the expense's own date and must never be recomputed at today's
 * rate — a later FX swing must not silently change a past balance.
 */
export interface Expense {
  id: string;
  tripId: string;
  description: string;
  /** Local calendar date the expense was incurred, no timezone. */
  date: string;
  /** Absent on purpose for one mock expense — Family G "missing price". */
  amount?: number;
  currency: string;
  /** Traveler id who paid. */
  payerId: string;
  shares: ExpenseShare[];
  /** Exchange rate from `currency` to the app's base currency, frozen at `date`. */
  fxRate?: number;
  /** `amount * fxRate`, frozen the same way — absent iff amount/fxRate are. */
  amountBase?: number;
}

/** Copied verbatim from docs/PRODUCT.md's rules-engine Violation type. */
export type ViolationSeverity = "blocking" | "warning" | "info";

export interface Violation {
  ruleId: string;
  severity: ViolationSeverity;
  message: string;
  affectedTravelers: string[];
  relatedBookingIds: string[];
  suggestion?: string;
}

export interface Trip {
  id: string;
  name: string;
  destination: string;
  /** Local calendar date at the destination, no timezone attached. */
  startDate: string;
  endDate: string;
  /** IANA zone of the destination — the place, never the viewer's browser. */
  ianaZone: string;
  travelerIds: string[];
  violations: Violation[];
  /**
   * PLACEHOLDER — Unsplash CDN URLs, mocked per trip in mocks.ts. There is
   * no real image strategy yet (licensing, storage, per-trip upload); this
   * field exists only so the Trips/trip-detail banners have something to
   * render. Absent trips must fall back to a generated visual, never a
   * broken image — see components/trips/trip-image-banner.tsx.
   */
  imageUrl?: string;
}

export type BookingType =
  "flight" | "train" | "lodging" | "activity" | "restaurant" | "transport";

// --- Booking details: the per-type polymorphic payload -----------------
//
// This is the intended shape of the real `bookings` table's JSONB `details`
// column (PRODUCT.md's "Contraintes d'architecture") AND the shape an LLM
// extraction must fill (feature 1) — a data contract that happens to have a
// screen, not a screen that happens to store data. `type` mirrors Booking's
// own `type` field exactly, so a booking's `type` says which union member
// its `details` must be. Defined with Zod (not a plain interface, unlike
// the rest of this file) specifically so the SAME schema gates both a
// human typing a booking by hand and an extraction result being corrected
// in the /inbox review queue — see lib/schemas/booking.ts, which embeds
// this schema in createBookingSchema, the one gate every booking passes
// through either way.
//
// Only FlightDetails is fully specified this session (see CADENCE.md's
// step-23 log for the flight-detail feature this unlocks). The rest get a
// minimal placeholder now so the union — and every booking's `details`
// field — already exists; giving them their real shape later is additive,
// not a refactor.

/**
 * One endpoint of a flight leg (a departure or an arrival). TIMEZONE RULE,
 * non-negotiable: `local` is ALWAYS a local wall-clock time, ALWAYS paired
 * with `ianaZone` resolved from THIS endpoint's own `iataCode` — never a
 * bare timestamp, and an arrival's zone must never be inferred from its
 * departure's (see lib/iata.ts's lookupAirport). `terminal`/`gate` are
 * optional on purpose: a real ticket frequently omits them, and an LLM
 * extraction returning partial data must not fail the whole pipeline over
 * a missing gate.
 */
const flightAirportEndpointSchema = z.object({
  iataCode: z.string().trim().length(3, "3-letter IATA code").toUpperCase(),
  airportName: z.string().trim().min(1, "Airport name is required"),
  city: z.string().trim().min(1, "City is required"),
  local: z.string().trim().min(1, "Local time is required"),
  ianaZone: z
    .string()
    .trim()
    .min(1, "Timezone could not be resolved — enter it before saving"),
  terminal: z.string().trim().optional(),
  gate: z.string().trim().optional(),
});
export type FlightAirportEndpoint = z.infer<typeof flightAirportEndpointSchema>;

const flightBaggageAllowanceSchema = z.object({
  cabin: z.string().trim().optional(),
  checked: z.string().trim().optional(),
});
export type FlightBaggageAllowance = z.infer<
  typeof flightBaggageAllowanceSchema
>;

export const FLIGHT_TRAVELER_CHECK_IN_STATUSES = [
  "not-checked-in",
  "checked-in",
] as const;
const flightTravelerCheckInStatusSchema = z.enum(
  FLIGHT_TRAVELER_CHECK_IN_STATUSES,
);
export type FlightTravelerCheckInStatus = z.infer<
  typeof flightTravelerCheckInStatusSchema
>;

/**
 * Seat/baggage/check-in for one traveler on one leg — reuses Ticket.holder's
 * embedding convention (a full Person, not just an id): the trip's own
 * travelers are already loaded client-side wherever this is edited, so no
 * extra id-resolution round trip is needed the way uploadTicket's holderId
 * needs one. `traveler: null` is a genuinely unassigned row (e.g. straight
 * off an extraction that hasn't been matched to anyone yet), rendered the
 * same "never silently drop it" way Tickets' Unassigned block does.
 */
const flightTravelerDetailsSchema = z.object({
  traveler: personSchema.nullable(),
  seat: z.string().trim().optional(),
  baggage: flightBaggageAllowanceSchema.optional(),
  checkInStatus: flightTravelerCheckInStatusSchema.optional(),
});
export type FlightTravelerDetails = z.infer<typeof flightTravelerDetailsSchema>;

/**
 * One leg of the flight. A Paris -> Doha -> Tokyo itinerary is ONE booking
 * with segments.length === 2 — never two separate bookings — so a layover
 * can be computed directly from one segment's `arrival` and the next's
 * `departure`, each already carrying its own zone.
 */
const flightSegmentSchema = z.object({
  airlineName: z.string().trim().min(1, "Airline is required"),
  /** Marketing carrier IATA code, e.g. "AF", "FR", "LH". */
  carrierCode: z.string().trim().min(2).max(3).toUpperCase(),
  flightNumber: z.string().trim().min(1, "Flight number is required"),
  /** Set only for a codeshare — this leg operated by someone other than the marketing carrier above. */
  operatingCarrierName: z.string().trim().optional(),
  operatingCarrierCode: z.string().trim().optional(),
  aircraftType: z.string().trim().optional(),
  cabinClass: z.string().trim().optional(),
  fareType: z.string().trim().optional(),
  departure: flightAirportEndpointSchema,
  arrival: flightAirportEndpointSchema,
  /** LOCAL to `departure.ianaZone` — check-in opens at the departure airport. */
  checkInOpensLocal: z.string().trim().optional(),
  travelers: z.array(flightTravelerDetailsSchema),
});
export type FlightSegment = z.infer<typeof flightSegmentSchema>;

const flightDetailsSchema = z.object({
  type: z.literal("flight"),
  /** Booking reference / PNR — covers the whole itinerary, every segment. */
  bookingReference: z.string().trim().optional(),
  segments: z
    .array(flightSegmentSchema)
    .min(1, "At least one flight leg is required"),
});
export type FlightDetails = z.infer<typeof flightDetailsSchema>;

// --- Minimal placeholders (see the file-level comment above) ------------

const trainDetailsSchema = z.object({ type: z.literal("train") });
export type TrainDetails = z.infer<typeof trainDetailsSchema>;

const lodgingDetailsSchema = z.object({ type: z.literal("lodging") });
export type LodgingDetails = z.infer<typeof lodgingDetailsSchema>;

const activityDetailsSchema = z.object({ type: z.literal("activity") });
export type ActivityDetails = z.infer<typeof activityDetailsSchema>;

const restaurantDetailsSchema = z.object({ type: z.literal("restaurant") });
export type RestaurantDetails = z.infer<typeof restaurantDetailsSchema>;

const transportDetailsSchema = z.object({ type: z.literal("transport") });
export type TransportDetails = z.infer<typeof transportDetailsSchema>;

export const bookingDetailsSchema = z.discriminatedUnion("type", [
  flightDetailsSchema,
  trainDetailsSchema,
  lodgingDetailsSchema,
  activityDetailsSchema,
  restaurantDetailsSchema,
  transportDetailsSchema,
]);
export type BookingDetails = z.infer<typeof bookingDetailsSchema>;

export interface Booking {
  id: string;
  tripId: string;
  type: BookingType;
  title: string;
  /** Local wall-clock time at the place — resolve with lib/time, not Date. */
  startLocal: string;
  ianaZone: string;
  /** End of the booking (arrival, checkout, closing time) — optional. */
  endLocal?: string | undefined;
  /** The end may be in a different place than the start (a flight). */
  endIanaZone?: string | undefined;
  confirmationNumber?: string | undefined;
  /** Absent on purpose for one mock booking — Family G "missing price". */
  price?: number | undefined;
  currency?: string | undefined;
  /**
   * Where this booking physically happens. Optional and mocked only for
   * trip_tokyo's bookings for now — most bookings have no coordinates yet,
   * and must still be listed (never silently dropped) when the trip map
   * can't plot them. See components/trips/trip-map.tsx.
   */
  lat?: number;
  lng?: number;
  /**
   * Set when a booking-import extraction (feature 1) landed with
   * 0.6–0.9 confidence: created, but shown with a "to verify" badge in the
   * trip timeline rather than treated as confirmed.
   */
  needsVerification?: boolean | undefined;
  /** Links back to the RawIngestion this booking was extracted from, if any. */
  rawIngestionId?: string | undefined;
  /**
   * The polymorphic per-type payload — see the file comment above. Its own
   * `type` must match this booking's `type` (enforced by
   * lib/schemas/booking.ts's createBookingSchema, the one gate every
   * booking passes through). Absent for every booking type not yet fully
   * specified, and for flight bookings created before this field existed.
   */
  details?: BookingDetails | undefined;
}

/**
 * A ticket belongs to a booking, never to a trip or a person directly — the
 * booking is the thing that was actually reserved (a flight, a museum slot,
 * a train), and a ticket is proof of one seat/entry on it. Generic by
 * design: nothing here is flight-specific (no PNR/seat/terminal — those are
 * a separate session's polymorphic JSONB shape, see CADENCE.md's "Out of
 * scope"). `holder: null` means genuinely unassigned, not "unknown" — the
 * UI must always render an unassigned ticket, in its own "Unassigned"
 * block, never drop it.
 *
 * `holder` embeds the full Person (not just an id) — same convention as
 * ConnectionRequest/TripInvitation embedding fromPerson/toPerson. A ticket
 * can be assigned to someone who isn't a Cadencer yet (that's what triggers
 * the trip-invitation flow), so an id alone wouldn't resolve to a name
 * through the app's usual "my Cadencers" lookups.
 */
export interface Ticket {
  id: string;
  bookingId: string;
  /** Mock filename standing in for a real upload — no real file handling this phase. */
  fileName: string;
  holder: Person | null;
  /** ISO instant the ticket was uploaded. */
  uploadedAt: string;
}

export interface UploadTicketInput {
  bookingId: string;
  fileName: string;
  /** Omitted/undefined and null are both "leave unassigned" — see Ticket.holderId. */
  holderId?: string | null | undefined;
}

export type TripInvitationStatus =
  "pending" | "accepted" | "declined" | "cancelled";

/**
 * An invitation to join a specific trip — distinct from a ConnectionRequest
 * (which joins my global Cadencer circle) because joining a trip is always
 * its own decision: a trip carries dates, locations, and later documents,
 * so being someone's Cadencer must never imply membership on their trip.
 * `trip`/`fromPerson`/`toPerson` are embedded, same convention as
 * ConnectionRequest, so the inbox and the invite-prompt UI don't need a
 * second lookup.
 */
export interface TripInvitation {
  id: string;
  trip: Trip;
  fromPerson: Person;
  toPerson: Person;
  status: TripInvitationStatus;
  /** ISO instant the invitation was sent. */
  createdAt: string;
}

export interface CreateTripInput {
  destination: string;
  /** Local calendar date, no timezone — see startDate on Trip. */
  startDate: string;
  endDate: string;
  travelerIds: string[];
}

// The `| undefined` unions below (not just `?`) are deliberate: this repo
// builds these objects programmatically from form state and extraction
// results, where an optional field is often explicitly `undefined` rather
// than omitted — exactOptionalPropertyTypes treats "key absent" and "key
// present with value undefined" as different things, and both need to
// type-check here.
export interface CreateBookingInput {
  tripId: string;
  type: BookingType;
  title: string;
  /**
   * Required for every non-flight booking. A flight's own startLocal/
   * ianaZone are DERIVED from its details.segments (first departure) rather
   * than entered directly — see lib/schemas/booking.ts's refine and
   * lib/api/client.ts's buildBooking, which computes them before the
   * booking is ever stored — so they're optional at this input layer.
   */
  startLocal?: string | undefined;
  ianaZone?: string | undefined;
  endLocal?: string | undefined;
  endIanaZone?: string | undefined;
  confirmationNumber?: string | undefined;
  price?: number | undefined;
  currency?: string | undefined;
  needsVerification?: boolean | undefined;
  rawIngestionId?: string | undefined;
  details?: BookingDetails | undefined;
}

export type RawIngestionSource = "pdf" | "screenshot" | "email-text";

/**
 * PRODUCT.md feature 1, rule 1: the raw content ingested is ALWAYS stored
 * (the real system's `raw_ingestions` table), for every import regardless
 * of confidence outcome, so extraction can be replayed once the schema
 * changes. `raw` is the pasted text for email-text imports; for pdf/
 * screenshot it's a mock filename — no real file upload or parsing happens
 * in this phase.
 */
export interface RawIngestion {
  id: string;
  tripId: string;
  source: RawIngestionSource;
  raw: string;
  /** ISO instant the import was submitted. */
  receivedAt: string;
}

/**
 * Fields exactly as an LLM extraction would return them: IATA codes and
 * LOCAL wall-clock times, deliberately never a timezone (PRODUCT.md rule 2)
 * — lib/iata.ts, not the LLM, resolves the actual IANA zone.
 */
export interface ExtractedBookingFields {
  type: BookingType;
  title: string;
  confirmationNumber?: string;
  /** Departure place for a flight, or the only place for anything else. */
  startIata?: string;
  startLocal: string;
  /** Arrival place — only meaningful when it differs from startIata (a flight). */
  endIata?: string;
  endLocal?: string;
  price?: number;
  currency?: string;
}

export interface ExtractionResult {
  id: string;
  rawIngestionId: string;
  /** 0..1 — drives the confidence triage (PRODUCT.md rule 3). */
  confidence: number;
  fields: ExtractedBookingFields;
}

export type ReviewQueueStatus = "pending" | "resolved" | "rejected";

/**
 * A <0.6-confidence extraction (or one whose IATA code couldn't be
 * resolved at all) that was NOT auto-created — sits in the manual review
 * queue until a human corrects and confirms it.
 */
export interface ReviewQueueItem {
  id: string;
  rawIngestion: RawIngestion;
  extraction: ExtractionResult;
  status: ReviewQueueStatus;
}

export type ImportOutcome = "auto-created" | "flagged" | "manual-review";

export interface BookingImportResult {
  outcome: ImportOutcome;
  rawIngestion: RawIngestion;
  extraction: ExtractionResult;
  /** Resolved from the IATA code(s); null when the code isn't in lib/iata's lookup. */
  resolvedStartZone: string | null;
  resolvedEndZone: string | null;
  /** Present only when outcome is "auto-created" or "flagged". */
  booking?: Booking;
  /** Present only when outcome is "manual-review". */
  reviewQueueItem?: ReviewQueueItem;
}
