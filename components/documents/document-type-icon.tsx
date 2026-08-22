import {
  BookUser,
  CreditCard,
  Stamp,
  HeartPulse,
  ShieldCheck,
  IdCard,
  Syringe,
} from "lucide-react";
import type { DocumentType } from "@/lib/api/types";

/**
 * Renders the icon for a document type directly (rather than resolving to a
 * component reference and rendering that), same pattern as
 * components/trips/booking-type-icon.tsx — avoids binding a dynamically
 * looked-up component to a capitalised local variable during render.
 */
export function DocumentTypeIcon({
  type,
  className,
}: {
  type: DocumentType;
  className?: string;
}) {
  switch (type) {
    case "passport":
      return <BookUser className={className} />;
    case "id-card":
      return <IdCard className={className} />;
    case "visa":
      return <Stamp className={className} />;
    case "ehic":
      return <HeartPulse className={className} />;
    case "insurance":
      return <ShieldCheck className={className} />;
    case "licence":
      return <CreditCard className={className} />;
    case "vaccination-record":
      return <Syringe className={className} />;
  }
}
