// TEMPORARY: stands in for the real cadence-api HTTP client. Every fetch
// below simulates a network round trip (artificial delay) and can be made
// to fail or return empty on demand, so screens exercise real loading/
// error/empty states even though the data is local. Wiring the real API
// is a change to this file alone — components only ever call these
// functions, never touch mocks.ts directly.

import { normalizeHandle } from "@/lib/handles";
import { scheduleFromFlightDetails } from "@/lib/flight-details";
import { resolveIataZone } from "@/lib/iata";
import { resolveDestinationZone } from "@/lib/places";
import { createBookingSchema } from "@/lib/schemas/booking";
import { createTripSchema } from "@/lib/schemas/trip";
import { uploadTicketSchema } from "@/lib/schemas/ticket";
import { now } from "@/lib/time";
import {
  mockBookings,
  mockCadencerIds,
  mockConnectionRequests,
  mockDocuments,
  mockExpenses,
  mockExtractionScenarios,
  mockPeople,
  mockRawIngestions,
  mockReviewQueue,
  mockTickets,
  mockTravelerProfiles,
  mockTripInvitations,
  mockTrips,
} from "./mocks";
import type {
  Booking,
  BookingImportResult,
  ConnectionRequest,
  CreateBookingInput,
  CreateTravelerProfileInput,
  CreateTripInput,
  Expense,
  ExtractionResult,
  Person,
  RawIngestion,
  RawIngestionSource,
  ReviewQueueItem,
  Ticket,
  TravelDocument,
  TravelerProfile,
  Trip,
  TripInvitation,
  UpdateTravelerProfileInput,
  UploadTicketInput,
} from "./types";

// Stands in for "the logged-in user" — no auth flow exists yet (see
// components/shell/user-menu.tsx). Every trip's mock travelerIds already
// include this id, so Leo has always implicitly been "me"; this just names
// it so the Cadencer-request flow has someone to send/receive as.
export const CURRENT_PERSON_ID = "trav_1";

const MOCK_DELAY_MS = 500;
// Analysing a booking import is deliberately slower than a plain fetch — it
// stands in for the "2-3s analysing" step PRODUCT.md's ingestion flow needs
// a real LLM call for.
const IMPORT_DELAY_MS = 2500;

let mockIdCounter = 0;
function nextMockId(prefix: string): string {
  mockIdCounter += 1;
  return `${prefix}_${mockIdCounter}`;
}

// Round-robins through mockExtractionScenarios so every confidence branch
// (auto/flagged/manual) is reachable by importing 4 times in a row.
let mockScenarioCursor = 0;

/**
 * A typed "resource does not exist" error, distinct from network/other
 * failures — callers branch on the type, not on a message string that a
 * real API's wording could change at any time.
 */
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

/**
 * Thrown instead of ever defaulting to UTC — a wrong zone corrupts every
 * screen downstream (day grouping, the calendar, document-expiry margins).
 */
export class UnresolvedZoneError extends Error {
  constructor(destination: string) {
    super(
      `Could not resolve a timezone for "${destination}" — refusing to create the trip.`,
    );
    this.name = "UnresolvedZoneError";
  }
}

// Module-level so a dev toggle anywhere (see components/dev/mock-controls)
// can flip it and have every query see the new behavior on next fetch.
let forceError = false;
let forceEmpty = false;

export function setForceMockError(value: boolean): void {
  forceError = value;
}

export function isForceMockErrorEnabled(): boolean {
  return forceError;
}

export function setForceMockEmpty(value: boolean): void {
  forceEmpty = value;
}

export function isForceMockEmptyEnabled(): boolean {
  return forceEmpty;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function simulateNetwork(): Promise<void> {
  await delay(MOCK_DELAY_MS);
  if (forceError) {
    throw new Error("Simulated network error");
  }
}

export async function fetchTrips(): Promise<Trip[]> {
  await simulateNetwork();
  // A fresh copy, not the live mockTrips reference: createTrip mutates that
  // array in place, and TanStack Query's tracked-query optimization skips
  // re-rendering when a refetch resolves to the exact same array object —
  // a real API response is never a shared mutable reference either.
  return forceEmpty ? [] : [...mockTrips];
}

export async function fetchTripById(id: string): Promise<Trip> {
  await simulateNetwork();
  const trip = mockTrips.find((candidate) => candidate.id === id);
  if (!trip) {
    throw new NotFoundError(`Trip "${id}" not found`);
  }
  return trip;
}

export async function fetchBookingsByTrip(tripId: string): Promise<Booking[]> {
  await simulateNetwork();
  if (forceEmpty) {
    return [];
  }
  return mockBookings.filter((booking) => booking.tripId === tripId);
}

/** My Cadencers — the people already in my circle, independent of any trip. */
export async function fetchCadencers(): Promise<Person[]> {
  await simulateNetwork();
  if (forceEmpty) return [];
  return mockPeople
    .filter((person) => mockCadencerIds.includes(person.id))
    .map((p) => ({ ...p }));
}

export async function fetchTravelerProfiles(): Promise<TravelerProfile[]> {
  await simulateNetwork();
  return forceEmpty ? [] : [...mockTravelerProfiles];
}

export async function fetchDocuments(): Promise<TravelDocument[]> {
  await simulateNetwork();
  return forceEmpty ? [] : [...mockDocuments];
}

export async function fetchExpensesByTrip(tripId: string): Promise<Expense[]> {
  await simulateNetwork();
  if (forceEmpty) {
    return [];
  }
  return mockExpenses.filter((expense) => expense.tripId === tripId);
}

// --- Mutations (step 17) ---------------------------------------------
//
// Same delay/force-error pattern as the fetchers above, but these also
// write into the mock arrays imported from ./mocks — in-memory only, reset
// on reload. This is the seam: swapping in the real API only ever touches
// this file, never a component.

function buildTrip(input: CreateTripInput): Trip {
  const parsed = createTripSchema.parse(input);
  const ianaZone = resolveDestinationZone(parsed.destination);
  if (!ianaZone) {
    // The schema's own refine already blocks this in practice — checked
    // again here so createTrip can never silently default to UTC even if
    // called with input that bypassed the form.
    throw new UnresolvedZoneError(parsed.destination);
  }

  const trip: Trip = {
    id: nextMockId("trip"),
    name: `Trip to ${parsed.destination}`,
    destination: parsed.destination,
    startDate: parsed.startDate,
    endDate: parsed.endDate,
    ianaZone,
    travelerIds: parsed.travelerIds,
    violations: [],
  };
  mockTrips.push(trip);
  return trip;
}

export async function createTrip(input: CreateTripInput): Promise<Trip> {
  await simulateNetwork();
  return buildTrip(input);
}

function buildBooking(input: CreateBookingInput): Booking {
  const parsed = createBookingSchema.parse(input);

  // A flight's schedule is derived from its own details.segments (first
  // departure, last arrival), never entered independently — the schema's
  // own refine already guarantees this resolves when parsed.type is
  // "flight", so the `!` assertions below can never actually fire.
  const schedule =
    parsed.details?.type === "flight"
      ? scheduleFromFlightDetails(parsed.details)
      : null;

  const booking: Booking = {
    ...parsed,
    id: nextMockId("book"),
    startLocal: schedule?.startLocal ?? parsed.startLocal!,
    ianaZone: schedule?.ianaZone ?? parsed.ianaZone!,
    endLocal: schedule?.endLocal ?? parsed.endLocal,
    endIanaZone: schedule?.endIanaZone ?? parsed.endIanaZone,
  };
  mockBookings.push(booking);
  return booking;
}

export async function createBooking(
  input: CreateBookingInput,
): Promise<Booking> {
  await simulateNetwork();
  return buildBooking(input);
}

export async function submitBookingImport(input: {
  tripId: string;
  source: RawIngestionSource;
  raw: string;
}): Promise<BookingImportResult> {
  await delay(IMPORT_DELAY_MS);
  if (forceError) {
    throw new Error("Simulated network error");
  }

  // Rule 1: the raw content is ALWAYS stored, for every import regardless
  // of what happens next, so extraction can be replayed later.
  const rawIngestion: RawIngestion = {
    id: nextMockId("ingest"),
    tripId: input.tripId,
    source: input.source,
    raw: input.raw,
    // now("utc") always returns a valid Instant, same as dateKey's contract.
    receivedAt: now("utc").toISO()!,
  };
  mockRawIngestions.push(rawIngestion);

  // mockExtractionScenarios is a fixed non-empty literal array and the
  // modulo always lands in range, so this index is never actually out of
  // bounds — noUncheckedIndexedAccess just can't see that statically.
  const scenario =
    mockExtractionScenarios[
      mockScenarioCursor % mockExtractionScenarios.length
    ]!;
  mockScenarioCursor += 1;

  const extraction: ExtractionResult = {
    id: nextMockId("extract"),
    rawIngestionId: rawIngestion.id,
    confidence: scenario.confidence,
    fields: scenario.fields,
  };

  // Rule 2: never trust the LLM's own timezone — resolve it ourselves from
  // the IATA code(s) it extracted. Null means the code isn't in the lookup;
  // that must be visible and correctable, never silently defaulted.
  const resolvedStartZone = resolveIataZone(extraction.fields.startIata);
  const resolvedEndZone = extraction.fields.endIata
    ? resolveIataZone(extraction.fields.endIata)
    : resolvedStartZone;

  function queueForReview(): BookingImportResult {
    const reviewQueueItem: ReviewQueueItem = {
      id: nextMockId("review"),
      rawIngestion,
      extraction,
      status: "pending",
    };
    mockReviewQueue.push(reviewQueueItem);
    return {
      outcome: "manual-review",
      rawIngestion,
      extraction,
      resolvedStartZone,
      resolvedEndZone,
      reviewQueueItem,
    };
  }

  // Rule 3: confidence triage. <0.6 never creates a booking on its own —
  // it's queued for a human to correct and confirm (resolveReviewItem
  // below), which is the only path from an extraction to a real booking.
  if (extraction.confidence < 0.6) {
    return queueForReview();
  }
  // An unresolved zone blocks auto-creation the same way a brand-new trip's
  // unresolved destination does, even at high confidence.
  if (!resolvedStartZone) {
    return queueForReview();
  }

  const booking = buildBooking({
    tripId: input.tripId,
    type: extraction.fields.type,
    title: extraction.fields.title,
    startLocal: extraction.fields.startLocal,
    ianaZone: resolvedStartZone,
    endLocal: extraction.fields.endLocal,
    endIanaZone:
      resolvedEndZone && resolvedEndZone !== resolvedStartZone
        ? resolvedEndZone
        : undefined,
    confirmationNumber: extraction.fields.confirmationNumber,
    price: extraction.fields.price,
    currency: extraction.fields.currency,
    needsVerification: extraction.confidence <= 0.9,
    rawIngestionId: rawIngestion.id,
  });

  return {
    outcome: extraction.confidence > 0.9 ? "auto-created" : "flagged",
    rawIngestion,
    extraction,
    resolvedStartZone,
    resolvedEndZone,
    booking,
  };
}

export async function fetchReviewQueue(): Promise<ReviewQueueItem[]> {
  await simulateNetwork();
  if (forceEmpty) {
    return [];
  }
  return mockReviewQueue.filter((item) => item.status === "pending");
}

/**
 * The ONLY path from a review-queue item to a real booking — corrected
 * fields go through createBookingSchema exactly like a manually-entered
 * booking, never the raw extraction directly.
 */
export async function resolveReviewItem(
  reviewItemId: string,
  correctedFields: CreateBookingInput,
): Promise<Booking> {
  await simulateNetwork();

  const item = mockReviewQueue.find(
    (candidate) => candidate.id === reviewItemId,
  );
  if (!item) {
    throw new NotFoundError(`Review queue item "${reviewItemId}" not found`);
  }

  const booking = buildBooking({
    ...correctedFields,
    rawIngestionId: item.rawIngestion.id,
  });
  item.status = "resolved";
  return booking;
}

export async function rejectReviewItem(reviewItemId: string): Promise<void> {
  await simulateNetwork();

  const item = mockReviewQueue.find(
    (candidate) => candidate.id === reviewItemId,
  );
  if (!item) {
    throw new NotFoundError(`Review queue item "${reviewItemId}" not found`);
  }
  item.status = "rejected";
}

// --- Traveler profile mutations -----------------------------------------
//
// A profile is keyed by travelerId alone (no separate id) — create refuses
// to double up on an existing profile, update refuses to invent one out of
// thin air. Both return a fresh object copy, never the array entry itself,
// same reasoning as fetchTrips' fix in step 17: a real API response is
// never a shared mutable reference.

function buildTravelerProfile(
  input: CreateTravelerProfileInput,
): TravelerProfile {
  return {
    travelerId: input.travelerId,
    maxWalkKmPerDay: input.maxWalkKmPerDay,
    wheelchair: input.wheelchair,
    earliestWakeTime: input.earliestWakeTime,
    afternoonBreakMinutes: input.afternoonBreakMinutes,
    dietary: input.dietary,
    allergies: input.allergies,
    childAge: input.childAge,
  };
}

export async function createTravelerProfile(
  input: CreateTravelerProfileInput,
): Promise<TravelerProfile> {
  await simulateNetwork();

  const existing = mockTravelerProfiles.some(
    (candidate) => candidate.travelerId === input.travelerId,
  );
  if (existing) {
    throw new Error(
      `Traveler "${input.travelerId}" already has a profile — use update instead`,
    );
  }

  const profile = buildTravelerProfile(input);
  mockTravelerProfiles.push(profile);
  return { ...profile };
}

export async function updateTravelerProfile(
  input: UpdateTravelerProfileInput,
): Promise<TravelerProfile> {
  await simulateNetwork();

  const index = mockTravelerProfiles.findIndex(
    (candidate) => candidate.travelerId === input.travelerId,
  );
  if (index === -1) {
    throw new NotFoundError(
      `No profile on file yet for traveler "${input.travelerId}"`,
    );
  }

  const profile = buildTravelerProfile(input);
  mockTravelerProfiles[index] = profile;
  return { ...profile };
}

// --- Cadencer connections (step 20) -------------------------------------
//
// Same delay/force-error pattern and fresh-copy-return discipline as every
// mutation above.

/**
 * PRIVACY: matches an EXACT handle only — see the comment on Person.handle
 * in lib/api/types.ts. No partial match, no fuzzy listing, no "people you
 * may know". This must stay true once this function is a real API call.
 */
export async function searchPersonByHandle(
  handleQuery: string,
): Promise<Person | null> {
  await simulateNetwork();
  const normalized = normalizeHandle(handleQuery);
  if (!normalized) return null;
  const match = mockPeople.find((person) => person.handle === normalized);
  return match ? { ...match } : null;
}

/** Pending requests touching me, either direction — the inbox filters incoming, the Cadencers search filters outgoing. */
export async function fetchConnectionRequests(): Promise<ConnectionRequest[]> {
  await simulateNetwork();
  if (forceEmpty) return [];
  return mockConnectionRequests
    .filter(
      (request) =>
        request.status === "pending" &&
        (request.fromPerson.id === CURRENT_PERSON_ID ||
          request.toPerson.id === CURRENT_PERSON_ID),
    )
    .map((request) => ({
      ...request,
      fromPerson: { ...request.fromPerson },
      toPerson: { ...request.toPerson },
    }));
}

export async function sendConnectionRequest(
  toPersonId: string,
): Promise<ConnectionRequest> {
  await simulateNetwork();

  const toPerson = mockPeople.find((person) => person.id === toPersonId);
  if (!toPerson) {
    throw new NotFoundError(`Person "${toPersonId}" not found`);
  }
  const fromPerson = mockPeople.find(
    (person) => person.id === CURRENT_PERSON_ID,
  );
  if (!fromPerson) {
    throw new NotFoundError(`Person "${CURRENT_PERSON_ID}" not found`);
  }

  const request: ConnectionRequest = {
    id: nextMockId("conn"),
    fromPerson,
    toPerson,
    status: "pending",
    createdAt: now("utc").toISO()!,
  };
  mockConnectionRequests.push(request);
  return { ...request };
}

export async function cancelConnectionRequest(
  requestId: string,
): Promise<void> {
  await simulateNetwork();
  const request = mockConnectionRequests.find(
    (candidate) => candidate.id === requestId,
  );
  if (!request) {
    throw new NotFoundError(`Connection request "${requestId}" not found`);
  }
  request.status = "cancelled";
}

/** Returns the freshly-added Cadencer — the caller uses this to confirm who just joined. */
export async function acceptConnectionRequest(
  requestId: string,
): Promise<Person> {
  await simulateNetwork();
  const request = mockConnectionRequests.find(
    (candidate) => candidate.id === requestId,
  );
  if (!request) {
    throw new NotFoundError(`Connection request "${requestId}" not found`);
  }
  request.status = "accepted";
  if (!mockCadencerIds.includes(request.fromPerson.id)) {
    mockCadencerIds.push(request.fromPerson.id);
  }
  return { ...request.fromPerson };
}

export async function declineConnectionRequest(
  requestId: string,
): Promise<void> {
  await simulateNetwork();
  const request = mockConnectionRequests.find(
    (candidate) => candidate.id === requestId,
  );
  if (!request) {
    throw new NotFoundError(`Connection request "${requestId}" not found`);
  }
  request.status = "declined";
}

// --- Tickets (step 22) --------------------------------------------------

export async function fetchTicketsByBooking(
  bookingId: string,
): Promise<Ticket[]> {
  await simulateNetwork();
  if (forceEmpty) return [];
  return mockTickets
    .filter((ticket) => ticket.bookingId === bookingId)
    .map((ticket) => ({ ...ticket }));
}

export async function uploadTicket(input: UploadTicketInput): Promise<Ticket> {
  await simulateNetwork();
  const parsed = uploadTicketSchema.parse(input);
  let holder: Person | null = null;
  if (parsed.holderId) {
    holder = mockPeople.find((person) => person.id === parsed.holderId) ?? null;
    if (!holder) {
      throw new NotFoundError(`Person "${parsed.holderId}" not found`);
    }
  }
  const ticket: Ticket = {
    id: nextMockId("tix"),
    bookingId: parsed.bookingId,
    fileName: parsed.fileName,
    holder,
    uploadedAt: now("utc").toISO()!,
  };
  mockTickets.push(ticket);
  return { ...ticket };
}

export async function assignTicketHolder(
  ticketId: string,
  holderId: string,
): Promise<Ticket> {
  await simulateNetwork();
  const ticket = mockTickets.find((candidate) => candidate.id === ticketId);
  if (!ticket) {
    throw new NotFoundError(`Ticket "${ticketId}" not found`);
  }
  const holder = mockPeople.find((person) => person.id === holderId);
  if (!holder) {
    throw new NotFoundError(`Person "${holderId}" not found`);
  }
  ticket.holder = { ...holder };
  return { ...ticket };
}

// --- Trip invitations (step 22) -----------------------------------------
//
// Distinct from Cadencer connections: joining a trip is always its own
// decision, never implied by an accepted friend request. Same delay/
// force-error pattern and fresh-copy-return discipline as every mutation
// above.

/** Pending invitations touching me, either direction. */
export async function fetchTripInvitations(): Promise<TripInvitation[]> {
  await simulateNetwork();
  if (forceEmpty) return [];
  return mockTripInvitations
    .filter(
      (invitation) =>
        invitation.status === "pending" &&
        (invitation.fromPerson.id === CURRENT_PERSON_ID ||
          invitation.toPerson.id === CURRENT_PERSON_ID),
    )
    .map((invitation) => ({
      ...invitation,
      fromPerson: { ...invitation.fromPerson },
      toPerson: { ...invitation.toPerson },
    }));
}

export async function sendTripInvitation(
  tripId: string,
  toPersonId: string,
): Promise<TripInvitation> {
  await simulateNetwork();

  const trip = mockTrips.find((candidate) => candidate.id === tripId);
  if (!trip) {
    throw new NotFoundError(`Trip "${tripId}" not found`);
  }
  const toPerson = mockPeople.find((person) => person.id === toPersonId);
  if (!toPerson) {
    throw new NotFoundError(`Person "${toPersonId}" not found`);
  }
  const fromPerson = mockPeople.find(
    (person) => person.id === CURRENT_PERSON_ID,
  );
  if (!fromPerson) {
    throw new NotFoundError(`Person "${CURRENT_PERSON_ID}" not found`);
  }

  const invitation: TripInvitation = {
    id: nextMockId("tripinv"),
    trip,
    fromPerson,
    toPerson,
    status: "pending",
    createdAt: now("utc").toISO()!,
  };
  mockTripInvitations.push(invitation);
  return { ...invitation };
}

export async function cancelTripInvitation(
  invitationId: string,
): Promise<void> {
  await simulateNetwork();
  const invitation = mockTripInvitations.find(
    (candidate) => candidate.id === invitationId,
  );
  if (!invitation) {
    throw new NotFoundError(`Trip invitation "${invitationId}" not found`);
  }
  invitation.status = "cancelled";
}

/**
 * The ONLY place a trip's travelerIds ever gains a new person — never
 * auto-added, always this explicit accept action from the invitation's
 * recipient (PRODUCT.md rule: joining a trip is always the recipient's
 * decision).
 */
export async function acceptTripInvitation(
  invitationId: string,
): Promise<Trip> {
  await simulateNetwork();
  const invitation = mockTripInvitations.find(
    (candidate) => candidate.id === invitationId,
  );
  if (!invitation) {
    throw new NotFoundError(`Trip invitation "${invitationId}" not found`);
  }
  invitation.status = "accepted";
  const trip = mockTrips.find(
    (candidate) => candidate.id === invitation.trip.id,
  );
  if (trip && !trip.travelerIds.includes(invitation.toPerson.id)) {
    trip.travelerIds.push(invitation.toPerson.id);
  }
  return { ...(trip ?? invitation.trip) };
}

export async function declineTripInvitation(
  invitationId: string,
): Promise<void> {
  await simulateNetwork();
  const invitation = mockTripInvitations.find(
    (candidate) => candidate.id === invitationId,
  );
  if (!invitation) {
    throw new NotFoundError(`Trip invitation "${invitationId}" not found`);
  }
  invitation.status = "declined";
}
