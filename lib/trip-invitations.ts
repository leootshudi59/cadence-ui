import type { TripInvitation } from "./api/types";

export type TripInvitationRelation =
  "already-on-trip" | "pending-outgoing" | "pending-incoming" | "none";

/**
 * Where a Person stands relative to one specific trip, right now — mirrors
 * lib/connections.ts's personConnectionStatus but scoped per-trip rather
 * than global, since trip membership and Cadencer status are deliberately
 * separate (see TripInvitation's doc comment).
 */
export function tripInvitationStatus(
  tripId: string,
  personId: string,
  currentPersonId: string,
  tripTravelerIds: string[],
  pendingInvitations: TripInvitation[],
): TripInvitationRelation {
  if (tripTravelerIds.includes(personId)) return "already-on-trip";
  if (
    pendingInvitations.some(
      (invitation) =>
        invitation.trip.id === tripId &&
        invitation.fromPerson.id === currentPersonId &&
        invitation.toPerson.id === personId,
    )
  ) {
    return "pending-outgoing";
  }
  if (
    pendingInvitations.some(
      (invitation) =>
        invitation.trip.id === tripId &&
        invitation.toPerson.id === currentPersonId &&
        invitation.fromPerson.id === personId,
    )
  ) {
    return "pending-incoming";
  }
  return "none";
}
