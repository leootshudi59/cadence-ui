import type { components } from "@/lib/api/generated/schema";

// The ONE place where the generated API types become the view models the
// trip components render. The generated types are the contract; components
// never import them (or the hand-written lib/api/types.ts) directly, so a
// contract change lands here and nowhere else.

type Schemas = components["schemas"];

/** What `GET /trips` (each item) and `GET /trips/{id}` return: the same shape. */
export type TripDto = Schemas["GetTripResponseDto_Output"];
export type TravelerDto = Schemas["GetTravelerResponseDto_Output"];
export type ParticipantDto = Schemas["GetParticipantResponseDto_Output"];

export type TripStatus = TripDto["status"];
export type ParticipantRole = ParticipantDto["role"];

export const TRIP_STATUS_LABEL: Readonly<Record<TripStatus, string>> = {
  draft: "Draft",
  planned: "Planned",
  ongoing: "Ongoing",
  past: "Past",
  cancelled: "Cancelled",
};

export interface TripView {
  id: string;
  /** The account that owns the trip (compare with the signed-in user id). */
  ownerId: string;
  /** The name the owner gave the trip. */
  title: string;
  /** City as the API resolved the destination. */
  city: string;
  /** "Narita, Japan": the API's city, and its country code shown as the country's name. */
  destinationLabel: string;
  /** Local calendar dates AT THE DESTINATION ("YYYY-MM-DD"), no zone attached. */
  startDate: string;
  endDate: string;
  /** IANA zone of the destination, resolved by the API: the place, never the viewer's. */
  ianaZone: string;
  status: TripStatus;
  /**
   * Always null: there is no image strategy yet (CADENCE.md item 11), so
   * every real trip renders the coral-gradient fallback. The API's
   * `coverImageUrl` is deliberately NOT read: an arbitrary host would also
   * crash next/image, which only allows configured hosts.
   */
  imageUrl: string | null;
}

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

/**
 * The API stores the destination's country as an ISO 3166-1 code ("JP"), so
 * a card would read "Narita, JP". A two-letter code is shown as its English
 * country name ("Japan"); anything else, or a code the runtime does not know
 * (it then answers the code itself, or "Unknown Region"), is shown exactly as
 * the API sent it. Display only: nothing is guessed or stored.
 */
export function countryLabel(country: string): string {
  if (!/^[A-Z]{2}$/.test(country)) return country;
  const name = regionNames.of(country);
  return name === undefined || name === country || name === "Unknown Region"
    ? country
    : name;
}

export function toTripView(dto: TripDto): TripView {
  return {
    id: dto.id,
    ownerId: dto.ownerId,
    title: dto.title,
    city: dto.destinationCity,
    destinationLabel: `${dto.destinationCity}, ${countryLabel(dto.destinationCountry)}`,
    startDate: dto.startDate,
    endDate: dto.endDate,
    ianaZone: dto.ianaZone,
    status: dto.status,
    imageUrl: null,
  };
}

/** Soonest trip first; the title breaks ties so the order is stable. */
export function toTripViews(dtos: readonly TripDto[]): TripView[] {
  return dtos
    .map(toTripView)
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) ||
        a.title.localeCompare(b.title),
    );
}

export type InviteStatus = ParticipantDto["inviteStatus"];

export interface ParticipantView {
  /** The traveler's id (a participant is a traveler on a trip). */
  id: string;
  name: string;
  role: ParticipantRole;
  inviteStatus: InviteStatus;
}

/** Shown when the API does not let the caller read that traveler (see below). */
export const UNKNOWN_TRAVELER_NAME = "Traveler";

/**
 * GET /travelers returns only the travelers the caller CONTROLS, so on a trip
 * shared by someone else the other participants' names cannot be read: they
 * fall back to a neutral label instead of vanishing or being invented.
 */
export function toParticipantViews(
  participants: readonly ParticipantDto[],
  travelers: readonly TravelerDto[],
): ParticipantView[] {
  const byId = new Map(travelers.map((t) => [t.id, t]));
  return participants.map((participant) => {
    const traveler = byId.get(participant.travelerId);
    return {
      id: participant.travelerId,
      name: traveler
        ? `${traveler.firstName} ${traveler.lastName}`.trim()
        : UNKNOWN_TRAVELER_NAME,
      role: participant.role,
      inviteStatus: participant.inviteStatus,
    };
  });
}
