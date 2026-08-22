import { Lock } from "lucide-react";
import { formatDate, fromLocal } from "@/lib/time";
import {
  documentTypeLabel,
  passportReturnMargin,
  type DocumentExpiryStatus,
} from "@/lib/documents";
import type { TravelDocument, Trip } from "@/lib/api/types";
import { DocumentTypeIcon } from "./document-type-icon";
import { DocumentStatusBadge } from "./document-status-badge";

export function DocumentRow({
  document,
  status,
  /** The soonest upcoming trip this holder is on, if any — drives the Family C margin below. */
  nearestTrip,
  viewerZone,
}: {
  document: TravelDocument;
  status: DocumentExpiryStatus;
  nearestTrip: Trip | undefined;
  viewerZone: string;
}) {
  const expiry = fromLocal({
    local: `${document.expiryDate}T00:00:00`,
    ianaZone: viewerZone,
  });
  const margin =
    document.type === "passport" && nearestTrip
      ? passportReturnMargin(
          document.expiryDate,
          nearestTrip.endDate,
          viewerZone,
        )
      : undefined;

  return (
    <div className="flex flex-col gap-1.5 rounded-lg px-3 py-2.5 ring-1 ring-border">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <DocumentTypeIcon
            type={document.type}
            className="size-4 text-muted-foreground"
          />
          <span className="text-sm font-medium">
            {documentTypeLabel(document.type)}
          </span>
          <span className="text-xs text-muted-foreground">
            {document.issuingCountry}
          </span>
        </div>
        <DocumentStatusBadge status={status} />
      </div>

      <p className="text-xs text-muted-foreground">
        Expires {formatDate(expiry)}
      </p>

      {margin && (
        <p
          className={
            margin.satisfiesSixMonthRule
              ? "text-xs text-emerald-700 dark:text-emerald-400"
              : "text-xs font-medium text-destructive"
          }
        >
          {margin.monthsAfterReturn >= 0
            ? `${margin.monthsAfterReturn.toFixed(1)} months of validity left after ${nearestTrip?.name}'s return`
            : `Expires ${Math.abs(margin.monthsAfterReturn).toFixed(1)} months BEFORE ${nearestTrip?.name}'s return`}
          {margin.satisfiesSixMonthRule ? "" : " — fails the 6-month rule"}
        </p>
      )}

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground italic">
        <Lock className="size-3" />
        {/*
          Client-side AES-GCM encryption (PBKDF2-derived key from the user's
          own passphrase) means the server — and this screen — never has the
          plaintext number, so there is nothing to reveal even if the mock
          data wanted to. numberEncrypted only confirms one is on file.
        */}
        Document number encrypted client-side
      </p>
    </div>
  );
}
