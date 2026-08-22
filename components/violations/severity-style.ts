import {
  OctagonAlert,
  TriangleAlert,
  Info,
  type LucideIcon,
} from "lucide-react";
import type { Violation, ViolationSeverity } from "@/lib/api/types";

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

// blocking > warning > info — used to sort and to pick a single
// representative severity for compact summaries (e.g. a trip card badge).
export const SEVERITY_RANK: Record<ViolationSeverity, number> = {
  blocking: 0,
  warning: 1,
  info: 2,
};

/** The most severe violation in the list, or undefined if there are none. */
export function worstSeverity(
  violations: Violation[],
): ViolationSeverity | undefined {
  return violations.reduce<ViolationSeverity | undefined>(
    (worst, violation) => {
      if (!worst || SEVERITY_RANK[violation.severity] < SEVERITY_RANK[worst]) {
        return violation.severity;
      }
      return worst;
    },
    undefined,
  );
}
