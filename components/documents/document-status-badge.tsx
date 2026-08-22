import { OctagonAlert, TriangleAlert, CircleCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { DocumentExpiryStatus } from "@/lib/documents";

const STATUS_LABEL: Record<DocumentExpiryStatus, string> = {
  expired: "Expired",
  "expiring-soon": "Expiring soon",
  valid: "Valid",
};

const STATUS_CLASS: Record<DocumentExpiryStatus, string> = {
  expired: "bg-destructive/10 text-destructive",
  "expiring-soon": "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  valid: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
};

/**
 * Renders the status icon directly per case (rather than looking it up into
 * a capitalised local variable) — same reasoning as
 * components/trips/booking-type-icon.tsx: no dynamically-resolved component
 * reference should ever be bound to a local during render.
 */
export function DocumentStatusBadge({
  status,
}: {
  status: DocumentExpiryStatus;
}) {
  return (
    <Badge className={STATUS_CLASS[status]}>
      {status === "expired" && <OctagonAlert />}
      {status === "expiring-soon" && <TriangleAlert />}
      {status === "valid" && <CircleCheck />}
      {STATUS_LABEL[status]}
    </Badge>
  );
}
