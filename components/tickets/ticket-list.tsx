"use client";

import { FileText, Ticket as TicketIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { InviteToTripBanner } from "@/components/tickets/invite-to-trip-banner";
import { TicketUploadDialog } from "@/components/tickets/ticket-upload-dialog";
import { TicketHolderPicker } from "@/components/tickets/ticket-holder-picker";
import {
  useAssignTicketHolderMutation,
  useTicketsByBookingQuery,
} from "@/lib/api/queries";
import { browserZone, formatDateTime, fromIso } from "@/lib/time";
import { groupTicketsByHolder, ticketHolderLabel } from "@/lib/tickets";
import type { Person, Trip } from "@/lib/api/types";

export function TicketList({
  bookingId,
  trip,
}: {
  bookingId: string;
  trip: Trip;
}) {
  const ticketsQuery = useTicketsByBookingQuery(bookingId);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-muted-foreground">Tickets</h3>
        <TicketUploadDialog bookingId={bookingId} />
      </div>

      {ticketsQuery.isLoading && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 2 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      )}

      {!ticketsQuery.isLoading && ticketsQuery.error && (
        <ErrorState
          message={ticketsQuery.error.message}
          onRetry={() => void ticketsQuery.refetch()}
        />
      )}

      {!ticketsQuery.isLoading &&
        !ticketsQuery.error &&
        ticketsQuery.data &&
        (ticketsQuery.data.length === 0 ? (
          <EmptyState
            icon={TicketIcon}
            title="No tickets yet"
            description="Upload a ticket and assign it to whoever's holding it — a flight boarding pass, a museum entry, anything on this booking works the same way."
          />
        ) : (
          <div className="flex flex-col gap-4">
            {groupTicketsByHolder(ticketsQuery.data).map((group) => (
              <TicketGroupSection
                key={group.holder?.id ?? "unassigned"}
                holder={group.holder}
                tickets={group.tickets}
                trip={trip}
              />
            ))}
          </div>
        ))}
    </div>
  );
}

function TicketGroupSection({
  holder,
  tickets,
  trip,
}: {
  holder: Person | null;
  tickets: ReturnType<typeof groupTicketsByHolder>[number]["tickets"];
  trip: Trip;
}) {
  const assignMutation = useAssignTicketHolderMutation();
  const onTrip = holder != null && trip.travelerIds.includes(holder.id);

  return (
    <div className="flex flex-col gap-1.5">
      <h4 className="text-xs font-semibold text-muted-foreground">
        {holder ? ticketHolderLabel(holder.name, tickets.length) : "Unassigned"}
      </h4>
      <div className="flex flex-col divide-y divide-border rounded-lg ring-1 ring-border">
        {tickets.map((ticket) => (
          <div key={ticket.id} className="flex items-center gap-3 px-3 py-2">
            <FileText className="size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{ticket.fileName}</p>
              <p className="text-xs text-muted-foreground">
                Uploaded{" "}
                {formatDateTime(fromIso(ticket.uploadedAt, browserZone()))}
              </p>
            </div>
            {holder === null && (
              <div className="w-40 shrink-0">
                <TicketHolderPicker
                  value={null}
                  onChange={(personId) => {
                    if (personId) {
                      assignMutation.mutate({
                        id: ticket.id,
                        holderId: personId,
                      });
                    }
                  }}
                  foundOther={null}
                  onFoundOtherChange={() => {}}
                />
              </div>
            )}
          </div>
        ))}
      </div>
      {holder && !onTrip && <InviteToTripBanner trip={trip} person={holder} />}
    </div>
  );
}
