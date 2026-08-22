// TEMPORARY — see types.ts. Typed constants only: no mock server, no MSW.
//
// One trip (trip_tokyo) is deliberately broken: it carries all five
// violation scenarios the Trips/Calendar screens need to render (tight
// connection, night without lodging, walking limit, passport expiry,
// missing price), plus two unanchored ones (missing return flight, passport
// expiring) whose relatedBookingIds is empty or points at no real booking —
// the Violation type never required otherwise. Most violations'
// relatedBookingIds anchors them to a real booking on the day they concern,
// which day-grouping in the UI derives from; the two unanchored ones
// instead render in the trip-level "Trip-level issues" block. trip_tokyo
// also carries a booking outside its own date range (Unscheduled block), a
// multi-night hotel stay (start/continuation/end rendering), and a
// violation whose relatedBookingIds point at two bookings on different
// days (B.overnight-transport-gap) — proves each violation renders exactly
// once, under the earliest day, instead of once per day it touches.
//
// trip_tokyo's bookings also carry lat/lng on 8 of 12 (the rest — the
// outbound flight, the return flight, the overnight train, and the
// mis-dated unscheduled booking — deliberately have none, so the trip map
// has something real to list-but-not-plot). trip.imageUrl is set on every
// trip except trip_iceland, which deliberately has none to exercise the
// image fallback.

import type {
  Booking,
  ConnectionRequest,
  Expense,
  ExtractionResult,
  Person,
  RawIngestion,
  ReviewQueueItem,
  Ticket,
  TravelDocument,
  TravelerProfile,
  Trip,
  TripInvitation,
} from "./types";

// Every known Person record — both my Cadencers (mockCadencerIds below) AND
// people I'm not connected to yet. A public directory listing everyone would
// itself be the privacy leak the handle-search comment in types.ts warns
// about; this array exists purely as the mock "database" client.ts searches
// by exact handle, never something the UI enumerates directly.
export const mockPeople: Person[] = [
  { id: "trav_1", name: "Leo", handle: "leo" },
  {
    id: "trav_2",
    name: "Amara",
    handle: "amara",
    passportExpiry: "2027-03-15",
  },
  { id: "trav_3", name: "Noah", handle: "noah" },
  // Deliberately has NO entry in mockTravelerProfiles below — exercises the
  // "no profile on file yet" card state and the Add-profile creation flow,
  // which the other three (all pre-filled) can't reach on their own.
  { id: "trav_4", name: "Sam", handle: "sam" },
  // --- NOT Cadencers yet (step 20) — the directory the friend-request flow
  // needs to be testable at all with a single-user mock. Reachable only by
  // exact-handle search, never listed. Yuki and Diego already sent Leo an
  // incoming request (see mockConnectionRequests); Priya has sent nothing
  // either direction, so searching her handle exercises a clean "Add
  // Cadencer" from scratch; Mateo is the other end of Leo's one seeded
  // OUTGOING request, proving the "Pending, cancellable" state.
  { id: "pers_yuki", name: "Yuki Tanaka", handle: "yuki" },
  { id: "pers_diego", name: "Diego Fernandez", handle: "diego" },
  { id: "pers_priya", name: "Priya Shah", handle: "priya" },
  { id: "pers_mateo", name: "Mateo Rossi", handle: "mateo" },
];

// Leo (trav_1) is treated as "me" throughout the mock layer — see
// lib/api/client.ts's CURRENT_PERSON_ID. My Cadencers are the people already
// in my circle, independent of which trips they've been on.
export const mockCadencerIds: string[] = [
  "trav_1",
  "trav_2",
  "trav_3",
  "trav_4",
];

// Mock BOTH directions (step 20): 2 incoming (Yuki, Diego -> Leo) so the
// inbox's Requests tab and its accept/decline actions are reachable without
// a second user account; 1 outgoing (Leo -> Mateo) so the "Pending,
// cancellable" state on the Cadencers search is reachable too, without
// requiring a live search first.
//
// IDs are descriptive ("conn_yuki_leo"), not "conn_N" — client.ts's
// nextMockId("conn") generates "conn_1", "conn_2", ... from a counter that
// resets on every page load, so a numeric seed id here WOULD collide with
// the first request sent in a fresh session and make Array.find resolve to
// the wrong record on cancel/accept/decline. Every other seed array in this
// file already follows this rule (doc_leo_passport, book_tk_outbound, ...); this
// one just needs the comment spelling out why, since the bug it prevents is
// silent and only shows up as "the wrong request changed state".
export const mockConnectionRequests: ConnectionRequest[] = [
  {
    id: "conn_yuki_leo",
    fromPerson: { id: "pers_yuki", name: "Yuki Tanaka", handle: "yuki" },
    toPerson: { id: "trav_1", name: "Leo", handle: "leo" },
    status: "pending",
    createdAt: "2026-08-15T09:12:00.000Z",
  },
  {
    id: "conn_diego_leo",
    fromPerson: { id: "pers_diego", name: "Diego Fernandez", handle: "diego" },
    toPerson: { id: "trav_1", name: "Leo", handle: "leo" },
    status: "pending",
    createdAt: "2026-08-17T18:40:00.000Z",
  },
  {
    id: "conn_leo_mateo",
    fromPerson: { id: "trav_1", name: "Leo", handle: "leo" },
    toPerson: { id: "pers_mateo", name: "Mateo Rossi", handle: "mateo" },
    status: "pending",
    createdAt: "2026-08-18T11:05:00.000Z",
  },
];

// One profile per traveler. Noah (age 4) is the "child" scenario feature 3
// asks for; Amara's wheelchair + allergy exercise the ANY aggregation mode
// against Leo/Noah who have neither, and all three carry a different
// maxWalkKmPerDay/earliestWakeTime so MIN/MAX aggregation is never a no-op.
export const mockTravelerProfiles: TravelerProfile[] = [
  {
    travelerId: "trav_1",
    maxWalkKmPerDay: 10,
    wheelchair: false,
    earliestWakeTime: "07:00",
    dietary: [],
    allergies: [],
  },
  {
    travelerId: "trav_2",
    maxWalkKmPerDay: 6,
    wheelchair: true,
    earliestWakeTime: "08:30",
    dietary: ["vegetarian"],
    allergies: ["peanuts"],
  },
  {
    travelerId: "trav_3",
    maxWalkKmPerDay: 3,
    wheelchair: false,
    earliestWakeTime: "09:00",
    afternoonBreakMinutes: 90,
    dietary: [],
    allergies: ["dairy"],
    childAge: 4,
  },
];

// Never a document number, not even a fake one — see TravelDocument's
// comment in types.ts. Four documents exercise the four required states:
// doc_leo_passport is already expired; doc_amara_passport is within the
// generic 90-day "expiring soon" window from today AND — the Family C case
// this screen must highlight — expires BEFORE her nearest upcoming trip's
// return date, failing the 6-months-after-return margin outright; doc_leo_ehic
// is comfortably valid; doc_noah_passport belongs to a minor (see Noah's
// profile above), valid but grouped separately by holder.
export const mockDocuments: TravelDocument[] = [
  {
    id: "doc_leo_passport",
    type: "passport",
    holderId: "trav_1",
    issuingCountry: "FR",
    expiryDate: "2026-05-12",
    numberEncrypted: true,
  },
  {
    id: "doc_amara_passport",
    type: "passport",
    holderId: "trav_2",
    issuingCountry: "FR",
    expiryDate: "2026-10-05",
    numberEncrypted: true,
  },
  {
    id: "doc_leo_ehic",
    type: "ehic",
    holderId: "trav_1",
    issuingCountry: "FR",
    expiryDate: "2029-06-30",
    numberEncrypted: true,
  },
  {
    id: "doc_noah_passport",
    type: "passport",
    holderId: "trav_3",
    issuingCountry: "FR",
    expiryDate: "2031-01-15",
    numberEncrypted: true,
  },
];

// Only trip_tokyo carries expenses — every other trip legitimately has none
// yet, which is exactly the /expenses empty state. Two currencies (EUR paid
// pre-trip, JPY paid on the ground) with different frozen fxRates prove the
// screen never recomputes at today's rate; exp_tk_dinner has no amount at
// all (Family G, mirrors the Sushi Dai booking's missing price) and is
// excluded from both totals and the balance below rather than crashing on
// it. Leo and Amara's shares net to a clean 85.38 EUR balance (Leo -> Amara)
// once the missing-price expense is excluded, so the settlement section has
// something real to simplify.
export const mockExpenses: Expense[] = [
  {
    id: "exp_tk_insurance",
    tripId: "trip_tokyo",
    description: "Travel insurance",
    date: "2026-11-20",
    amount: 45,
    currency: "EUR",
    payerId: "trav_1",
    shares: [
      { travelerId: "trav_1", amount: 22.5 },
      { travelerId: "trav_2", amount: 22.5 },
    ],
    fxRate: 1,
    amountBase: 45,
  },
  {
    id: "exp_tk_jrpass",
    tripId: "trip_tokyo",
    description: "7-day JR regional pass",
    date: "2026-12-06",
    amount: 33000,
    currency: "JPY",
    payerId: "trav_2",
    shares: [
      { travelerId: "trav_1", amount: 16500 },
      { travelerId: "trav_2", amount: 16500 },
    ],
    fxRate: 0.0062,
    amountBase: 204.6,
  },
  {
    id: "exp_tk_snacks",
    tripId: "trip_tokyo",
    description: "Convenience store snacks & drinks",
    date: "2026-12-07",
    amount: 4200,
    currency: "JPY",
    payerId: "trav_1",
    shares: [
      { travelerId: "trav_1", amount: 2100 },
      { travelerId: "trav_2", amount: 2100 },
    ],
    fxRate: 0.0062,
    amountBase: 26.04,
  },
  {
    // No amount at all — Family G "missing price", same booking this
    // mirrors (book_tk_dinner) already carries the equivalent violation.
    id: "exp_tk_dinner",
    tripId: "trip_tokyo",
    description: "Sushi Dai omakase dinner",
    date: "2026-12-09",
    currency: "JPY",
    payerId: "trav_1",
    shares: [],
  },
  {
    id: "exp_tk_souvenirs",
    tripId: "trip_tokyo",
    description: "Souvenirs",
    date: "2026-12-10",
    amount: 9800,
    currency: "JPY",
    payerId: "trav_2",
    shares: [
      { travelerId: "trav_1", amount: 3000 },
      { travelerId: "trav_2", amount: 6800 },
    ],
    fxRate: 0.0062,
    amountBase: 60.76,
  },
];

export const mockTrips: Trip[] = [
  {
    id: "trip_tokyo",
    name: "Tokyo whirlwind",
    destination: "Tokyo, Japan",
    startDate: "2026-12-05",
    endDate: "2026-12-12",
    ianaZone: "Asia/Tokyo",
    travelerIds: ["trav_1", "trav_2"],
    imageUrl:
      "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1200&q=80&auto=format&fit=crop",
    violations: [
      {
        ruleId: "B.connection-too-short",
        severity: "blocking",
        message:
          "Only 35 min between arrival in Helsinki (13:40) and departure to Tokyo (14:15) — below the 45 min minimum connection at HEL.",
        affectedTravelers: ["trav_1", "trav_2"],
        relatedBookingIds: ["book_tk_outbound"],
        suggestion: "Rebook with a longer layover, or look for a direct route.",
      },
      {
        ruleId: "D.walking-limit-exceeded",
        severity: "warning",
        message:
          "7 December plans about 17 km of walking, above the group's 8 km/day limit.",
        affectedTravelers: ["trav_1", "trav_2"],
        relatedBookingIds: ["book_tk_walk1", "book_tk_walk2"],
        suggestion:
          "Split the market tour and the walking tour across two days, or add a transit leg between them.",
      },
      {
        ruleId: "A.night-without-lodging",
        severity: "blocking",
        message: "No accommodation booked for the night of 9 December.",
        affectedTravelers: ["trav_1", "trav_2"],
        relatedBookingIds: ["book_tk_dinner"],
        suggestion:
          "Book a hotel for the night of 9 December before the trip starts.",
      },
      {
        ruleId: "G.missing-price",
        severity: "info",
        message: "No price recorded for the Sushi Dai dinner booking.",
        affectedTravelers: [],
        relatedBookingIds: ["book_tk_dinner"],
        suggestion: "Add the price to keep the trip budget accurate.",
      },
      {
        // Proves the single-assignment fix: relatedBookingIds points at two
        // bookings on two DIFFERENT days (8 and 9 December), with no shared
        // multi-day span between them. Before the fix, this rendered once
        // under each day; after the fix it renders exactly once, under the
        // earliest day (8 December).
        ruleId: "B.overnight-transport-gap",
        severity: "warning",
        message:
          "Only 40 min between Golden Gai closing (23:50) and the first train back (00:30) — Tokyo's trains stop overnight.",
        affectedTravelers: ["trav_1", "trav_2"],
        relatedBookingIds: ["book_tk_night1", "book_tk_night2"],
        suggestion:
          "Book a taxi for the gap, or plan to stay out until trains resume.",
      },
      {
        ruleId: "C.passport-expiry",
        severity: "blocking",
        message:
          "Amara's passport expires 15 March 2027, less than 6 months after the return date of 12 December 2026.",
        affectedTravelers: ["trav_2"],
        relatedBookingIds: ["book_tk_return"],
        suggestion:
          "Renew the passport before departure — Japan requires 6 months' validity beyond the return date.",
      },
      // The two entries below are deliberately unanchored — the Violation
      // type never requires relatedBookingIds to be non-empty or to match a
      // real booking, and rule families A and C are exactly where that
      // happens in practice (a missing booking, or a document check with no
      // booking to point at). They exercise the "Trip-level issues" block.
      {
        ruleId: "A.missing-return-flight",
        severity: "blocking",
        message:
          "No return flight found for this trip — every outbound leg needs a way back.",
        affectedTravelers: ["trav_1", "trav_2"],
        relatedBookingIds: [],
        suggestion:
          "Add a return flight before the trip is considered complete.",
      },
      {
        ruleId: "C.passport-expiring-soon",
        severity: "warning",
        message:
          "Leo's passport expires within 9 months of this trip's return date.",
        affectedTravelers: ["trav_1"],
        relatedBookingIds: ["book_tk_nonexistent"],
        suggestion: "Renew the passport well ahead of the next trip.",
      },
    ],
  },
  {
    id: "trip_kyoto",
    name: "Kyoto in autumn",
    destination: "Kyoto, Japan",
    startDate: "2026-11-02",
    endDate: "2026-11-09",
    ianaZone: "Asia/Tokyo",
    travelerIds: ["trav_1", "trav_2"],
    imageUrl:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&q=80&auto=format&fit=crop",
    violations: [],
  },
  {
    id: "trip_lisbon",
    name: "Family reunion",
    destination: "Lisbon, Portugal",
    startDate: "2027-04-14",
    endDate: "2027-04-21",
    ianaZone: "Europe/Lisbon",
    // trav_4 (Sam) rides along with no profile on file — the group
    // aggregate's "excluded, no profile yet" fallback needs at least one
    // profile-less traveler on a real trip to be reachable in the browser.
    travelerIds: ["trav_1", "trav_2", "trav_3", "trav_4"],
    imageUrl:
      "https://images.unsplash.com/photo-1585208798174-6cedd86e019a?w=1200&q=80&auto=format&fit=crop",
    violations: [],
  },
  {
    // Deliberately carries NO imageUrl — exercises the coral-gradient
    // fallback (components/trips/trip-image-banner.tsx) on both /trips and
    // the trip detail header, never a broken image or blank box.
    id: "trip_iceland",
    name: "Iceland ring road",
    destination: "Reykjavik, Iceland",
    startDate: "2027-06-01",
    endDate: "2027-06-10",
    ianaZone: "Atlantic/Reykjavik",
    travelerIds: ["trav_1"],
    violations: [],
  },
  {
    id: "trip_barcelona",
    name: "Barcelona long weekend",
    destination: "Barcelona, Spain",
    startDate: "2026-03-13",
    endDate: "2026-03-16",
    ianaZone: "Europe/Madrid",
    travelerIds: ["trav_1", "trav_3"],
    imageUrl:
      "https://images.unsplash.com/photo-1523531294919-4bcd7c65e216?w=1200&q=80&auto=format&fit=crop",
    violations: [],
  },
  {
    // Amara's own trip, Leo (CURRENT_PERSON_ID) deliberately NOT in
    // travelerIds — the trip a seeded incoming TripInvitation below can
    // meaningfully invite him to. Every other mock trip already includes
    // Leo, so without this one there'd be no trip left to receive an
    // invitation for.
    id: "trip_provence",
    name: "Provence lavender fields",
    destination: "Aix-en-Provence, France",
    startDate: "2027-07-05",
    endDate: "2027-07-12",
    ianaZone: "Europe/Paris",
    travelerIds: ["trav_2"],
    imageUrl:
      "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?w=1200&q=80&auto=format&fit=crop",
    violations: [],
  },
];

export const mockBookings: Booking[] = [
  // --- trip_tokyo (deliberately broken) ---
  {
    // Paris -> Helsinki -> Tokyo via one stop: exactly the "ONE booking with
    // two legs, not two bookings" shape CLAUDE.md's step-23 brief calls for
    // — this used to be book_tk_out1 + book_tk_out2, two separate Booking
    // records for what is really a single connecting itinerary. Merged this
    // step; startLocal/ianaZone/endLocal/endIanaZone below are DERIVED from
    // details.segments (see lib/flight-details.ts's scheduleFromFlightDetails)
    // and kept in sync with segments[0].departure / segments[-1].arrival by
    // hand here, the same way lib/api/client.ts's buildBooking computes them
    // for a booking created through the form. The 35-minute Helsinki layover
    // is deliberately tight — it's what B.connection-too-short (above) is
    // about, and now the segment layout's own layover row shows the exact
    // same 35 min the violation text quotes.
    id: "book_tk_outbound",
    tripId: "trip_tokyo",
    type: "flight",
    title: "AY1234/AY73 Paris CDG -> Tokyo NRT via Helsinki",
    startLocal: "2026-12-05T09:15:00",
    ianaZone: "Europe/Paris",
    endLocal: "2026-12-06T07:15:00",
    endIanaZone: "Asia/Tokyo",
    confirmationNumber: "XJ7K9P",
    price: 1100,
    currency: "EUR",
    details: {
      type: "flight",
      bookingReference: "XJ7K9P",
      segments: [
        {
          airlineName: "Finnair",
          carrierCode: "AY",
          // Just the designator, not the full "AY1234" — the UI concatenates
          // carrierCode + flightNumber itself (see flight-detail-view.tsx).
          flightNumber: "1234",
          aircraftType: "Airbus A320",
          cabinClass: "Economy",
          fareType: "Value",
          departure: {
            iataCode: "CDG",
            airportName: "Paris Charles de Gaulle",
            city: "Paris",
            local: "2026-12-05T09:15:00",
            ianaZone: "Europe/Paris",
            terminal: "2E",
            gate: "K34",
          },
          arrival: {
            iataCode: "HEL",
            airportName: "Helsinki-Vantaa",
            city: "Helsinki",
            local: "2026-12-05T13:40:00",
            ianaZone: "Europe/Helsinki",
            terminal: "T2",
            // Gate deliberately not recorded yet — exercises the visible
            // "Gate not assigned yet" gap the brief requires.
          },
          checkInOpensLocal: "2026-12-05T07:15:00",
          travelers: [
            {
              traveler: mockPeople.find((person) => person.id === "trav_1")!,
              seat: "14C",
              baggage: { cabin: "1x8kg", checked: "1x23kg" },
              checkInStatus: "checked-in",
            },
            {
              traveler: mockPeople.find((person) => person.id === "trav_2")!,
              seat: "14D",
              baggage: { cabin: "1x8kg", checked: "1x23kg" },
              checkInStatus: "checked-in",
            },
          ],
        },
        {
          airlineName: "Finnair",
          carrierCode: "AY",
          flightNumber: "73",
          aircraftType: "Airbus A350",
          cabinClass: "Economy",
          fareType: "Value",
          departure: {
            iataCode: "HEL",
            airportName: "Helsinki-Vantaa",
            city: "Helsinki",
            local: "2026-12-05T14:15:00",
            ianaZone: "Europe/Helsinki",
            terminal: "T2",
            gate: "31",
          },
          arrival: {
            iataCode: "NRT",
            airportName: "Tokyo Narita",
            city: "Tokyo",
            local: "2026-12-06T07:15:00",
            ianaZone: "Asia/Tokyo",
            terminal: "1",
            // Gate not known until closer to arrival — another deliberate gap.
          },
          travelers: [
            {
              traveler: mockPeople.find((person) => person.id === "trav_1")!,
              // Seat deliberately left unassigned on this leg — the brief's
              // "missing gate/seat" scenario, on the SAME booking that also
              // proves the "everything filled in" case on the first leg.
              baggage: { cabin: "1x8kg", checked: "1x23kg" },
              checkInStatus: "not-checked-in",
            },
            {
              traveler: mockPeople.find((person) => person.id === "trav_2")!,
              seat: "31A",
              baggage: { cabin: "1x8kg", checked: "1x23kg" },
              checkInStatus: "not-checked-in",
            },
          ],
        },
      ],
    },
  },
  {
    id: "book_tk_transfer",
    tripId: "trip_tokyo",
    type: "transport",
    title: "Narita Express to Shinjuku",
    startLocal: "2026-12-06T08:15:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-12-06T09:35:00",
    price: 30,
    currency: "EUR",
    lat: 35.6896,
    lng: 139.7006,
  },
  {
    // Spans three nights (6th, 7th, 8th) plus checkout on the 9th — the
    // multi-night lodging mock exercising start/continuation/end rendering.
    id: "book_tk_lodging1",
    tripId: "trip_tokyo",
    type: "lodging",
    title: "Shinjuku Granbell Hotel",
    startLocal: "2026-12-06T15:00:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-12-09T11:00:00",
    price: 540,
    currency: "EUR",
    lat: 35.6944,
    lng: 139.7036,
  },
  {
    id: "book_tk_walk1",
    tripId: "trip_tokyo",
    type: "activity",
    title: "Tsukiji Outer Market walking food tour",
    startLocal: "2026-12-07T08:00:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-12-07T11:00:00",
    price: 120,
    currency: "EUR",
    lat: 35.6654,
    lng: 139.7707,
  },
  {
    id: "book_tk_walk2",
    tripId: "trip_tokyo",
    type: "activity",
    title: "Asakusa & Ueno self-guided walking tour",
    startLocal: "2026-12-07T13:00:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-12-07T18:00:00",
    price: 0,
    currency: "EUR",
    lat: 35.7148,
    lng: 139.7967,
  },
  {
    // The "museum with three visitors" scenario from the Tickets feature
    // brief — a non-flight booking type carrying tickets, proving Tickets
    // works identically across booking types, not just flights.
    id: "book_tk_museum",
    tripId: "trip_tokyo",
    type: "activity",
    title: "teamLab Planets digital art museum",
    startLocal: "2026-12-08T10:00:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-12-08T13:00:00",
    price: 25,
    currency: "EUR",
    lat: 35.6467,
    lng: 139.793,
  },
  {
    id: "book_tk_dinner",
    tripId: "trip_tokyo",
    type: "restaurant",
    title: "Sushi Dai omakase dinner",
    startLocal: "2026-12-09T19:00:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-12-09T20:30:00",
    confirmationNumber: "SD-9981",
    // price deliberately omitted — Family G "missing price" violation
    lat: 35.6455,
    lng: 139.771,
  },
  {
    // Pair proving the single-assignment fix (see the
    // B.overnight-transport-gap violation above): two separate, non-spanning
    // bookings that straddle midnight on two different calendar days.
    id: "book_tk_night1",
    tripId: "trip_tokyo",
    type: "activity",
    title: "Golden Gai bar hopping",
    startLocal: "2026-12-08T21:00:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-12-08T23:50:00",
    price: 40,
    currency: "EUR",
    lat: 35.6938,
    lng: 139.7034,
  },
  {
    id: "book_tk_night2",
    tripId: "trip_tokyo",
    type: "transport",
    title: "First train back to the hotel",
    startLocal: "2026-12-09T00:30:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-12-09T01:00:00",
    price: 3,
    currency: "EUR",
  },
  {
    id: "book_tk_lodging2",
    tripId: "trip_tokyo",
    type: "lodging",
    title: "Park Hyatt Tokyo",
    startLocal: "2026-12-10T15:00:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-12-12T11:00:00",
    price: 780,
    currency: "EUR",
    lat: 35.6853,
    lng: 139.6906,
  },
  {
    // The single-leg flight mock (vs. book_tk_outbound's two legs above) —
    // exercises the segment-per-leg layout with segments.length === 1, no
    // layover row.
    id: "book_tk_return",
    tripId: "trip_tokyo",
    type: "flight",
    title: "AF275 Tokyo NRT -> Paris CDG",
    startLocal: "2026-12-12T17:50:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-12-12T22:20:00",
    endIanaZone: "Europe/Paris",
    confirmationNumber: "AF275Y",
    price: 950,
    currency: "EUR",
    details: {
      type: "flight",
      bookingReference: "XJ7K9P",
      segments: [
        {
          airlineName: "Air France",
          carrierCode: "AF",
          flightNumber: "275",
          aircraftType: "Boeing 777-300ER",
          cabinClass: "Economy",
          fareType: "Value",
          departure: {
            iataCode: "NRT",
            airportName: "Tokyo Narita",
            city: "Tokyo",
            local: "2026-12-12T17:50:00",
            ianaZone: "Asia/Tokyo",
            terminal: "1",
            gate: "22",
          },
          arrival: {
            iataCode: "CDG",
            airportName: "Paris Charles de Gaulle",
            city: "Paris",
            local: "2026-12-12T22:20:00",
            ianaZone: "Europe/Paris",
            terminal: "2E",
            // Gate not yet assigned this far out — another deliberate gap.
          },
          checkInOpensLocal: "2026-12-12T14:50:00",
          travelers: [
            {
              traveler: mockPeople.find((person) => person.id === "trav_1")!,
              seat: "22A",
              baggage: { cabin: "1x8kg", checked: "1x23kg" },
              checkInStatus: "not-checked-in",
            },
            {
              traveler: mockPeople.find((person) => person.id === "trav_2")!,
              seat: "22B",
              baggage: { cabin: "1x8kg", checked: "1x23kg" },
              checkInStatus: "not-checked-in",
            },
          ],
        },
      ],
    },
  },
  {
    // Deliberately outside trip_tokyo's date range (2026-12-05..12), in any
    // zone — exercises the "Unscheduled" safety net: never silently dropped.
    id: "book_tk_unscheduled",
    tripId: "trip_tokyo",
    type: "activity",
    title: "Pre-trip planning call (mis-dated booking)",
    startLocal: "2026-11-20T10:00:00",
    ianaZone: "Europe/Paris",
    endLocal: "2026-11-20T10:30:00",
    price: 0,
    currency: "EUR",
  },

  // --- trip_kyoto ---
  {
    id: "book_ky_out",
    tripId: "trip_kyoto",
    type: "flight",
    title: "AF276 Paris CDG -> Osaka KIX",
    startLocal: "2026-11-02T11:20:00",
    ianaZone: "Europe/Paris",
    endLocal: "2026-11-03T07:10:00",
    endIanaZone: "Asia/Tokyo",
    confirmationNumber: "K7QX2M",
    price: 780,
    currency: "EUR",
  },
  {
    id: "book_ky_transfer",
    tripId: "trip_kyoto",
    type: "transport",
    title: "Haruka Express, Kansai Airport -> Kyoto",
    startLocal: "2026-11-03T08:00:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-11-03T09:20:00",
    price: 35,
    currency: "EUR",
  },
  {
    id: "book_ky_lodging",
    tripId: "trip_kyoto",
    type: "lodging",
    title: "Ryokan Sakura, Kyoto",
    startLocal: "2026-11-03T15:00:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-11-09T11:00:00",
    price: 1620,
    currency: "EUR",
  },
  {
    id: "book_ky_hike",
    tripId: "trip_kyoto",
    type: "activity",
    title: "Fushimi Inari sunrise hike",
    startLocal: "2026-11-05T06:30:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-11-05T09:00:00",
    price: 0,
    currency: "EUR",
  },
  {
    id: "book_ky_dinner",
    tripId: "trip_kyoto",
    type: "restaurant",
    title: "Kaiseki dinner at Kikunoi",
    startLocal: "2026-11-06T18:30:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-11-06T20:30:00",
    confirmationNumber: "KIK-4471",
    price: 320,
    currency: "EUR",
  },
  {
    id: "book_ky_return",
    tripId: "trip_kyoto",
    type: "flight",
    title: "AF277 Osaka KIX -> Paris CDG",
    startLocal: "2026-11-09T13:15:00",
    ianaZone: "Asia/Tokyo",
    endLocal: "2026-11-09T18:40:00",
    endIanaZone: "Europe/Paris",
    confirmationNumber: "K7QX9R",
    price: 810,
    currency: "EUR",
  },

  // --- trip_lisbon ---
  {
    id: "book_ls_out",
    tripId: "trip_lisbon",
    type: "flight",
    title: "TP422 Paris CDG -> Lisbon LIS",
    startLocal: "2027-04-14T10:05:00",
    ianaZone: "Europe/Paris",
    endLocal: "2027-04-14T11:35:00",
    endIanaZone: "Europe/Lisbon",
    confirmationNumber: "TP422F",
    price: 640,
    currency: "EUR",
  },
  {
    id: "book_ls_lodging",
    tripId: "trip_lisbon",
    type: "lodging",
    title: "Alfama guesthouse",
    startLocal: "2027-04-14T15:00:00",
    ianaZone: "Europe/Lisbon",
    endLocal: "2027-04-21T11:00:00",
    price: 980,
    currency: "EUR",
  },
  {
    id: "book_ls_activity",
    tripId: "trip_lisbon",
    type: "activity",
    title: "Belem Tower guided tour",
    startLocal: "2027-04-16T10:00:00",
    ianaZone: "Europe/Lisbon",
    endLocal: "2027-04-16T11:30:00",
    price: 90,
    currency: "EUR",
  },
  {
    id: "book_ls_dinner",
    tripId: "trip_lisbon",
    type: "restaurant",
    title: "Time Out Market dinner",
    startLocal: "2027-04-18T19:30:00",
    ianaZone: "Europe/Lisbon",
    endLocal: "2027-04-18T21:00:00",
    price: 140,
    currency: "EUR",
  },
  {
    id: "book_ls_return",
    tripId: "trip_lisbon",
    type: "flight",
    title: "TP423 Lisbon LIS -> Paris CDG",
    startLocal: "2027-04-21T13:20:00",
    ianaZone: "Europe/Lisbon",
    endLocal: "2027-04-21T16:45:00",
    endIanaZone: "Europe/Paris",
    confirmationNumber: "TP423F",
    price: 260,
    currency: "EUR",
  },

  // --- trip_barcelona (past) ---
  {
    id: "book_bcn_out",
    tripId: "trip_barcelona",
    type: "flight",
    title: "VY8001 Paris ORY -> Barcelona BCN",
    startLocal: "2026-03-13T07:40:00",
    ianaZone: "Europe/Paris",
    endLocal: "2026-03-13T09:25:00",
    endIanaZone: "Europe/Madrid",
    confirmationNumber: "VY8001Z",
    price: 95,
    currency: "EUR",
  },
  {
    id: "book_bcn_lodging",
    tripId: "trip_barcelona",
    type: "lodging",
    title: "Hotel Casa Elisa",
    startLocal: "2026-03-13T14:00:00",
    ianaZone: "Europe/Madrid",
    endLocal: "2026-03-16T11:00:00",
    price: 450,
    currency: "EUR",
  },
  {
    id: "book_bcn_return",
    tripId: "trip_barcelona",
    type: "flight",
    title: "VY8002 Barcelona BCN -> Paris ORY",
    startLocal: "2026-03-16T18:10:00",
    ianaZone: "Europe/Madrid",
    endLocal: "2026-03-16T19:55:00",
    endIanaZone: "Europe/Paris",
    confirmationNumber: "VY8002Z",
    price: 110,
    currency: "EUR",
  },

  // --- trip_iceland: intentionally has no bookings at all ---
];

// Mutable in-memory state for this session's mutations (step 17). A page
// reload resets everything — there is no persistence layer yet. Kept in
// this file, next to the seed data, so lib/api/client.ts stays the only
// place that knows HOW state is mutated; this file only owns the data.
export const mockRawIngestions: RawIngestion[] = [];
export const mockReviewQueue: ReviewQueueItem[] = [];

// Tickets (step 22). Seeded on two different booking TYPES to prove Tickets
// is generic, not flight-only: book_tk_museum (activity) carries one ticket
// each for Leo and Amara plus a genuinely unassigned one (exercises the
// grouped-by-holder view AND the "Unassigned" block without any interaction
// first); book_tk_outbound (flight) carries a single ticket for Leo, so the
// flight booking has something real to show too.
export const mockTickets: Ticket[] = [
  {
    id: "tix_museum_leo",
    bookingId: "book_tk_museum",
    fileName: "teamlab-ticket-leo.pdf",
    holder: mockPeople.find((person) => person.id === "trav_1")!,
    uploadedAt: "2026-11-25T10:00:00.000Z",
  },
  {
    id: "tix_museum_amara",
    bookingId: "book_tk_museum",
    fileName: "teamlab-ticket-amara.pdf",
    holder: mockPeople.find((person) => person.id === "trav_2")!,
    uploadedAt: "2026-11-25T10:00:00.000Z",
  },
  {
    id: "tix_museum_unassigned",
    bookingId: "book_tk_museum",
    fileName: "teamlab-ticket-3.pdf",
    holder: null,
    uploadedAt: "2026-11-25T10:01:00.000Z",
  },
  {
    id: "tix_flight_leo",
    bookingId: "book_tk_outbound",
    fileName: "AY73-boarding-pass-leo.pdf",
    holder: mockPeople.find((person) => person.id === "trav_1")!,
    uploadedAt: "2026-11-20T08:30:00.000Z",
  },
];

// Trip invitations (step 22) — distinct from mockConnectionRequests: joining
// a trip is never implied by being someone's Cadencer (see TripInvitation's
// doc comment in types.ts). One seeded INCOMING invitation (Amara -> Leo,
// for trip_provence, which Leo is deliberately not on — see mockTrips) so
// the receive path (accept/decline from the inbox Requests tab) is
// testable without first sending one from the browser. `trip` embeds the
// actual mockTrips object rather than a duplicated literal, so its
// travelerIds/violations can never drift out of sync with the trip itself.
export const mockTripInvitations: TripInvitation[] = [
  {
    id: "tripinv_amara_leo_provence",
    trip: mockTrips.find((trip) => trip.id === "trip_provence")!,
    fromPerson: {
      id: "trav_2",
      name: "Amara",
      handle: "amara",
      passportExpiry: "2027-03-15",
    },
    toPerson: { id: "trav_1", name: "Leo", handle: "leo" },
    status: "pending",
    createdAt: "2026-08-19T14:20:00.000Z",
  },
];

// The 4 canned booking-import scenarios (step 17), covering every triage
// branch: >0.9 auto-created (flight, both IATA codes resolve), 0.6-0.9
// flagged twice (a lodging booking and an activity booking, both resolve),
// and <0.6 manual review (a restaurant booking with a garbled title and an
// IATA code — "ZZZ" — that lib/iata.ts deliberately can't resolve, so the
// review screen has a real "unresolved zone, correct it" case to show).
// submitBookingImport cycles through these round-robin so every branch is
// reachable by importing 4 times in a row.
export const mockExtractionScenarios: Omit<
  ExtractionResult,
  "id" | "rawIngestionId"
>[] = [
  {
    confidence: 0.96,
    fields: {
      type: "flight",
      title: "AF008 Paris CDG -> New York JFK",
      confirmationNumber: "AF008Q",
      startIata: "CDG",
      startLocal: "2027-01-10T10:15:00",
      endIata: "JFK",
      endLocal: "2027-01-10T13:05:00",
      price: 540,
      currency: "EUR",
    },
  },
  {
    confidence: 0.78,
    fields: {
      type: "lodging",
      title: "Hotel Artemide, Rome",
      confirmationNumber: "HA-2291",
      startIata: "FCO",
      startLocal: "2027-02-03T14:00:00",
      endLocal: "2027-02-06T11:00:00",
      price: 410,
      currency: "EUR",
    },
  },
  {
    confidence: 0.65,
    fields: {
      type: "activity",
      title: "London Eye — VIP capsule",
      confirmationNumber: "LE-7734",
      startIata: "LHR",
      startLocal: "2027-03-22T16:30:00",
      endLocal: "2027-03-22T17:15:00",
      price: 65,
      currency: "GBP",
    },
  },
  {
    confidence: 0.38,
    fields: {
      // Deliberately vague — simulates a noisy OCR/LLM extraction from a
      // low-quality scan, the realistic reason a real import would score
      // this low.
      type: "restaurant",
      title: "Dinner reservation (title unclear from scan)",
      startIata: "ZZZ",
      startLocal: "2027-04-05T19:30:00",
    },
  },
];
