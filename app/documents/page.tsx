"use client";

import { FileText } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCadencersQuery,
  useDocumentsQuery,
  useTripsQuery,
} from "@/lib/api/queries";
import { documentExpiryStatus, nearestUpcomingTrip } from "@/lib/documents";
import { browserZone } from "@/lib/time";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { DocumentRow } from "@/components/documents/document-row";
import type { TravelDocument } from "@/lib/api/types";

const UNKNOWN_HOLDER_KEY = "unknown";

export default function DocumentsPage() {
  const documentsQuery = useDocumentsQuery();
  const travelersQuery = useCadencersQuery();
  const tripsQuery = useTripsQuery();

  const isLoading =
    documentsQuery.isLoading ||
    travelersQuery.isLoading ||
    tripsQuery.isLoading;
  const error =
    documentsQuery.error ?? travelersQuery.error ?? tripsQuery.error;

  function retry() {
    void documentsQuery.refetch();
    void travelersQuery.refetch();
    void tripsQuery.refetch();
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 py-6">
        <Skeleton className="h-8 w-48" />
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-6">
        <ErrorState message={error.message} onRetry={retry} />
      </div>
    );
  }

  const documents = documentsQuery.data ?? [];
  const travelers = travelersQuery.data ?? [];
  const trips = tripsQuery.data ?? [];
  const travelersById = new Map(
    travelers.map((traveler) => [traveler.id, traveler]),
  );
  const viewerZone = browserZone();

  // Every document is assigned to exactly ONE bucket: its holder, or a
  // visible "Unknown holder" fallback for a dangling holderId — never
  // silently dropped, mirroring the Trip-level-issues pattern used for
  // orphaned violations on the trip detail screen.
  const documentsByHolder = new Map<string, TravelDocument[]>();
  for (const document of documents) {
    const key = travelersById.has(document.holderId)
      ? document.holderId
      : UNKNOWN_HOLDER_KEY;
    const bucket = documentsByHolder.get(key);
    if (bucket) {
      bucket.push(document);
    } else {
      documentsByHolder.set(key, [document]);
    }
  }

  return (
    <div className="flex flex-col gap-6 py-6">
      <h1 className="text-2xl font-semibold">Documents</h1>

      {documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents yet"
          description="Passports, visas, insurance and other travel documents will show up here, grouped by holder."
        />
      ) : (
        <div className="flex flex-col gap-6">
          {travelers.map((traveler) => {
            const holderDocuments = documentsByHolder.get(traveler.id);
            if (!holderDocuments) return null;
            const nearestTrip = nearestUpcomingTrip(
              trips,
              traveler.id,
              viewerZone,
            );

            return (
              <div key={traveler.id} className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold text-muted-foreground">
                  {traveler.name}
                </h2>
                <div className="flex flex-col gap-2">
                  {holderDocuments.map((document) => (
                    <DocumentRow
                      key={document.id}
                      document={document}
                      status={documentExpiryStatus(
                        document.expiryDate,
                        viewerZone,
                      )}
                      nearestTrip={nearestTrip}
                      viewerZone={viewerZone}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          {documentsByHolder.has(UNKNOWN_HOLDER_KEY) && (
            <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border p-3">
              <h2 className="text-sm font-semibold text-muted-foreground">
                Unknown holder
              </h2>
              <div className="flex flex-col gap-2">
                {documentsByHolder.get(UNKNOWN_HOLDER_KEY)?.map((document) => (
                  <DocumentRow
                    key={document.id}
                    document={document}
                    status={documentExpiryStatus(
                      document.expiryDate,
                      viewerZone,
                    )}
                    nearestTrip={undefined}
                    viewerZone={viewerZone}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
