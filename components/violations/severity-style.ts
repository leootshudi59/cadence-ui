import {
  OctagonAlert,
  TriangleAlert,
  Info,
  type LucideIcon,
} from "lucide-react";
import {
  SEVERITY_RANK,
  worstSeverity,
  type ViolationSeverity,
} from "@/lib/api/http/adapters/booking";

interface SeverityStyle {
  label: string;
  icon: LucideIcon;
  badgeClassName: string;
  borderClassName: string;
}

// Severity drives the visual treatment everywhere a violation appears —
// blocking/warning/info must read as clearly different at a glance, not
// just by their label.
export const SEVERITY_STYLES: Record<ViolationSeverity, SeverityStyle> = {
  blocking: {
    label: "Blocking",
    icon: OctagonAlert,
    badgeClassName: "bg-destructive/10 text-destructive",
    borderClassName: "border-l-destructive",
  },
  warning: {
    label: "Warning",
    icon: TriangleAlert,
    badgeClassName: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
    borderClassName: "border-l-amber-500",
  },
  info: {
    label: "Info",
    icon: Info,
    badgeClassName: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
    borderClassName: "border-l-sky-500",
  },
};

// The severity order and "worst of" live with the adapters (one definition for
// the timeline, the calendar and the trip cards); re-exported for the styles'
// existing importers.
export { SEVERITY_RANK, worstSeverity };
