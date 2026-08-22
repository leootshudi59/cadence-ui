import type { Person, Ticket } from "./api/types";

export interface TicketGroup {
  holder: Person | null;
  tickets: Ticket[];
}

/**
 * Groups tickets by holder, unassigned last but never dropped — the
 * booking-detail Tickets section renders every group, including the
 * holder: null one, per PRODUCT's "never hidden" requirement.
 */
export function groupTicketsByHolder(tickets: Ticket[]): TicketGroup[] {
  const byHolderId = new Map<string | null, TicketGroup>();
  for (const ticket of tickets) {
    const key = ticket.holder?.id ?? null;
    const group = byHolderId.get(key);
    if (group) {
      group.tickets.push(ticket);
    } else {
      byHolderId.set(key, { holder: ticket.holder, tickets: [ticket] });
    }
  }

  const groups = [...byHolderId.values()];
  const unassignedIndex = groups.findIndex((group) => group.holder === null);
  if (unassignedIndex !== -1 && unassignedIndex !== groups.length - 1) {
    const [unassigned] = groups.splice(unassignedIndex, 1);
    groups.push(unassigned!);
  }
  return groups;
}

/**
 * "Amara's ticket" / "Amara's tickets" — an EasyJet-style per-person label,
 * deliberately possessive-by-name rather than by pronoun: Person carries no
 * gender/pronoun field, and guessing one from a name is exactly the mistake
 * the app should not make.
 */
export function ticketHolderLabel(name: string, count: number): string {
  return `${name}'s ticket${count === 1 ? "" : "s"}`;
}
