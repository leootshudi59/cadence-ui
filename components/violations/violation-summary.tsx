import type {
  ViolationSeverity,
  ViolationView,
} from "@/lib/api/http/adapters/booking";
import { SeverityBadge } from "./severity-badge";
import { SEVERITY_RANK } from "./severity-style";

/** Compact "2 Blocking · 1 Warning" row — used on trip cards and headers. */
export function ViolationSummary({
  violations,
  badgeClassName,
}: {
  violations: readonly ViolationView[];
  /** Override each badge's background/text, e.g. a solid chip over a photo hero. */
  badgeClassName?: string;
}) {
  const counts = new Map<ViolationSeverity, number>();
  for (const violation of violations) {
    counts.set(violation.severity, (counts.get(violation.severity) ?? 0) + 1);
  }

  const severities = [...counts.keys()].sort(
    (a, b) => SEVERITY_RANK[a] - SEVERITY_RANK[b],
  );

  if (severities.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {severities.map((severity) => (
        <SeverityBadge
          key={severity}
          severity={severity}
          count={counts.get(severity)}
          className={badgeClassName}
        />
      ))}
    </div>
  );
}
