import type { ConnectionRequest } from "./api/types";

export type PersonConnectionStatus =
  "self" | "cadencer" | "pending-outgoing" | "pending-incoming" | "none";

/**
 * Where a searched-up Person stands relative to me, right now — drives which
 * action the search result card offers (nothing for myself, "Pending" +
 * cancel for an outgoing request I already sent, a pointer to the inbox for
 * one they sent me, "Add Cadencer" otherwise).
 */
export function personConnectionStatus(
  personId: string,
  currentPersonId: string,
  cadencerIds: string[],
  pendingRequests: ConnectionRequest[],
): PersonConnectionStatus {
  if (personId === currentPersonId) return "self";
  if (cadencerIds.includes(personId)) return "cadencer";
  if (
    pendingRequests.some(
      (request) =>
        request.fromPerson.id === currentPersonId &&
        request.toPerson.id === personId,
    )
  ) {
    return "pending-outgoing";
  }
  if (
    pendingRequests.some(
      (request) =>
        request.toPerson.id === currentPersonId &&
        request.fromPerson.id === personId,
    )
  ) {
    return "pending-incoming";
  }
  return "none";
}

/** The specific pending outgoing request to this person, if any — needed to cancel it. */
export function findOutgoingRequest(
  personId: string,
  currentPersonId: string,
  pendingRequests: ConnectionRequest[],
): ConnectionRequest | undefined {
  return pendingRequests.find(
    (request) =>
      request.fromPerson.id === currentPersonId &&
      request.toPerson.id === personId,
  );
}
