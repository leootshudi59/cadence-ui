"use client";

import { Check, X } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  useAcceptTripInvitationMutation,
  useDeclineTripInvitationMutation,
} from "@/lib/api/queries";
import { formatDate, fromLocal } from "@/lib/time";
import type { TripInvitation } from "@/lib/api/types";

// Same date-only formatting convention as components/trips/trip-card.tsx's
// own tripDate helper — startDate/endDate carry no timezone of their own.
function tripDate(dateOnly: string, ianaZone: string) {
  return formatDate(fromLocal({ local: `${dateOnly}T00:00:00`, ianaZone }));
}

/**
 * One incoming trip invitation — accepting adds me to the trip's
 * travelerIds (the only place that ever happens, see acceptTripInvitation
 * in lib/api/client.ts), declining does nothing further. Never merged into
 * ConnectionRequestCard's UI: a friend request and a trip invitation act on
 * different objects and must stay visibly separate (see CADENCE.md step 20's
 * inbox note, extended here).
 */
export function TripInvitationCard({
  invitation,
}: {
  invitation: TripInvitation;
}) {
  const acceptMutation = useAcceptTripInvitationMutation();
  const declineMutation = useDeclineTripInvitationMutation();
  const pending = acceptMutation.isPending || declineMutation.isPending;

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3 sm:flex-1">
          <Avatar size="sm">
            <AvatarFallback>
              {invitation.fromPerson.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{invitation.trip.name}</p>
            <p className="text-xs text-muted-foreground">
              {invitation.fromPerson.name} invited you —{" "}
              {tripDate(invitation.trip.startDate, invitation.trip.ianaZone)} to{" "}
              {tripDate(invitation.trip.endDate, invitation.trip.ianaZone)}
            </p>
            {(acceptMutation.isError || declineMutation.isError) && (
              <p className="mt-1 text-xs text-destructive">
                {(acceptMutation.error ?? declineMutation.error)?.message}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 flex-1 sm:h-7 sm:flex-none"
            disabled={pending}
            onClick={() => declineMutation.mutate(invitation.id)}
          >
            <X />
            Decline
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-11 flex-1 sm:h-7 sm:flex-none"
            disabled={pending}
            onClick={() => acceptMutation.mutate(invitation.id)}
          >
            <Check />
            Accept
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
