"use client";

import { Check, Loader2, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CURRENT_PERSON_ID } from "@/lib/api/client";
import {
  useCadencersQuery,
  useConnectionRequestsQuery,
  useSendConnectionRequestMutation,
  useSendTripInvitationMutation,
  useTripInvitationsQuery,
} from "@/lib/api/queries";
import { personConnectionStatus } from "@/lib/connections";
import { tripInvitationStatus } from "@/lib/trip-invitations";
import type { Person, Trip } from "@/lib/api/types";

/**
 * A ticket assigned to someone not yet on this trip offers to invite them —
 * never auto-added, always their own decision to accept (see
 * TripInvitation's doc comment). If they're already a Cadencer this is one
 * step (send the trip invitation); if not, it's explicitly two steps — a
 * friend request AND a trip invitation — shown as two distinct lines so
 * neither is a silent side effect of the other, per the brief.
 */
export function InviteToTripBanner({
  trip,
  person,
}: {
  trip: Trip;
  person: Person;
}) {
  const cadencersQuery = useCadencersQuery();
  const requestsQuery = useConnectionRequestsQuery();
  const tripInvitationsQuery = useTripInvitationsQuery();
  const friendMutation = useSendConnectionRequestMutation();
  const tripMutation = useSendTripInvitationMutation();

  const cadencerIds = cadencersQuery.data?.map((p) => p.id) ?? [];
  const connectionStatus = personConnectionStatus(
    person.id,
    CURRENT_PERSON_ID,
    cadencerIds,
    requestsQuery.data ?? [],
  );
  const tripStatus = tripInvitationStatus(
    trip.id,
    person.id,
    CURRENT_PERSON_ID,
    trip.travelerIds,
    tripInvitationsQuery.data ?? [],
  );

  if (tripStatus === "already-on-trip") return null;

  if (tripStatus === "pending-outgoing" || tripMutation.isSuccess) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-dashed border-border p-2 text-xs text-muted-foreground">
        <Check className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        Trip invitation sent to {person.name} — joining is their decision.
      </div>
    );
  }

  if (tripStatus === "pending-incoming") {
    return (
      <p className="rounded-lg border border-dashed border-border p-2 text-xs text-muted-foreground">
        {person.name} already has a pending invitation to this trip.
      </p>
    );
  }

  const isCadencer = connectionStatus === "cadencer";

  if (isCadencer) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-border p-2">
        <p className="text-xs text-muted-foreground">
          {person.name} isn&apos;t on this trip yet.
        </p>
        <Button
          type="button"
          size="sm"
          className="h-7"
          disabled={tripMutation.isPending}
          onClick={() =>
            tripMutation.mutate({ tripId: trip.id, toPersonId: person.id })
          }
        >
          <UserPlus />
          {tripMutation.isPending ? "Inviting…" : "Invite to this trip"}
        </Button>
      </div>
    );
  }

  // Not a friend yet: two explicit steps, each with its own visible outcome.
  const friendRequestAlreadySent = connectionStatus === "pending-outgoing";
  const step1Done = friendRequestAlreadySent || friendMutation.isSuccess;

  function onInvite() {
    if (friendRequestAlreadySent) {
      tripMutation.mutate({ tripId: trip.id, toPersonId: person.id });
      return;
    }
    friendMutation.mutate(person.id, {
      onSuccess: () => {
        tripMutation.mutate({ tripId: trip.id, toPersonId: person.id });
      },
    });
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border p-2">
      <p className="text-xs text-muted-foreground">
        {person.name} isn&apos;t a Cadencer yet, and isn&apos;t on this trip.
        Inviting them is two steps:
      </p>
      <ol className="flex flex-col gap-1 text-xs">
        <StepLine
          label="Send a friend request"
          done={step1Done}
          pending={friendMutation.isPending}
          error={friendMutation.isError}
        />
        <StepLine
          label="Send a trip invitation"
          done={tripMutation.isSuccess}
          pending={tripMutation.isPending}
          error={tripMutation.isError}
        />
      </ol>
      {!step1Done && !friendMutation.isPending && (
        <Button
          type="button"
          size="sm"
          className="h-7 self-start"
          onClick={onInvite}
        >
          <UserPlus />
          Invite to trip
        </Button>
      )}
      {step1Done && !tripMutation.isSuccess && !tripMutation.isPending && (
        <Button
          type="button"
          size="sm"
          className="h-7 self-start"
          onClick={() =>
            tripMutation.mutate({ tripId: trip.id, toPersonId: person.id })
          }
        >
          Send trip invitation
        </Button>
      )}
    </div>
  );
}

function StepLine({
  label,
  done,
  pending,
  error,
}: {
  label: string;
  done: boolean;
  pending: boolean;
  error: boolean;
}) {
  return (
    <li className="flex items-center gap-1.5">
      {pending ? (
        <Loader2 className="size-3.5 shrink-0 animate-spin text-muted-foreground" />
      ) : done ? (
        <Check className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <span className="size-3.5 shrink-0 rounded-full border border-border" />
      )}
      <span className={done ? "text-foreground" : "text-muted-foreground"}>
        {label}
      </span>
      {error && (
        <Badge
          variant="outline"
          className="border-destructive text-destructive"
        >
          Failed
        </Badge>
      )}
    </li>
  );
}
