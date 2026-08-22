"use client";

import { Inbox, UserPlus } from "lucide-react";
import { CURRENT_PERSON_ID } from "@/lib/api/client";
import {
  useConnectionRequestsQuery,
  useReviewQueueQuery,
  useTripInvitationsQuery,
  useTripsQuery,
} from "@/lib/api/queries";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReviewQueueItemCard } from "@/components/inbox/review-queue-item-card";
import { ConnectionRequestCard } from "@/components/inbox/connection-request-card";
import { TripInvitationCard } from "@/components/inbox/trip-invitation-card";

export default function InboxPage() {
  const queueQuery = useReviewQueueQuery();
  const tripsQuery = useTripsQuery();
  const requestsQuery = useConnectionRequestsQuery();
  const tripInvitationsQuery = useTripInvitationsQuery();

  const isLoading =
    queueQuery.isLoading ||
    tripsQuery.isLoading ||
    requestsQuery.isLoading ||
    tripInvitationsQuery.isLoading;
  const error =
    queueQuery.error ??
    tripsQuery.error ??
    requestsQuery.error ??
    tripInvitationsQuery.error;

  function retry() {
    void queueQuery.refetch();
    void tripsQuery.refetch();
    void requestsQuery.refetch();
    void tripInvitationsQuery.refetch();
  }

  const tripsById = new Map(
    (tripsQuery.data ?? []).map((trip) => [trip.id, trip]),
  );
  const incomingRequests = (requestsQuery.data ?? []).filter(
    (request) => request.toPerson.id === CURRENT_PERSON_ID,
  );
  const incomingTripInvitations = (tripInvitationsQuery.data ?? []).filter(
    (invitation) => invitation.toPerson.id === CURRENT_PERSON_ID,
  );

  return (
    <div className="flex flex-col gap-6 py-6">
      <div>
        <h1 className="text-2xl font-semibold">Inbox</h1>
        <p className="text-sm text-muted-foreground">
          Everything waiting on you — booking imports to correct and confirm,
          and Cadencer requests to accept or decline.
        </p>
      </div>

      {isLoading && (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 2 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      )}

      {!isLoading && error && (
        <ErrorState message={error.message} onRetry={retry} />
      )}

      {!isLoading && !error && (
        <Tabs defaultValue="to-review">
          <TabsList>
            <TabsTrigger value="to-review">To review</TabsTrigger>
            <TabsTrigger value="requests">
              Requests
              {incomingRequests.length + incomingTripInvitations.length > 0
                ? ` (${incomingRequests.length + incomingTripInvitations.length})`
                : ""}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="to-review" className="flex flex-col gap-4 pt-4">
            {queueQuery.data && queueQuery.data.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Nothing to review"
                description="Low-confidence booking imports will show up here, with the raw input right next to the extracted fields for correction."
              />
            ) : (
              (queueQuery.data ?? []).map((item) => (
                <ReviewQueueItemCard
                  key={item.id}
                  item={item}
                  trip={tripsById.get(item.rawIngestion.tripId)}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="requests" className="flex flex-col gap-6 pt-4">
            {incomingRequests.length === 0 &&
            incomingTripInvitations.length === 0 ? (
              <EmptyState
                icon={UserPlus}
                title="No pending requests"
                description="Cadencer requests and trip invitations sent to you will show up here."
              />
            ) : (
              <>
                {incomingRequests.length > 0 && (
                  <div className="flex flex-col gap-3">
                    <h2 className="text-sm font-semibold text-muted-foreground">
                      Friend requests
                    </h2>
                    {incomingRequests.map((request) => (
                      <ConnectionRequestCard
                        key={request.id}
                        request={request}
                      />
                    ))}
                  </div>
                )}
                {incomingTripInvitations.length > 0 && (
                  <div className="flex flex-col gap-3">
                    <h2 className="text-sm font-semibold text-muted-foreground">
                      Trip invitations
                    </h2>
                    {incomingTripInvitations.map((invitation) => (
                      <TripInvitationCard
                        key={invitation.id}
                        invitation={invitation}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
