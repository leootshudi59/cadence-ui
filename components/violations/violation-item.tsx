import { cn } from "@/lib/utils";
import type { ViolationView } from "@/lib/api/http/adapters/booking";
import { SeverityBadge } from "./severity-badge";
import { SEVERITY_STYLES } from "./severity-style";

/**
 * One alert exactly as the API computed it: its severity, its rule id
 * (`A.NIGHT_WITHOUT_LODGING`, `B.CONNECTION_TOO_SHORT`…), its own message and,
 * when there is one, its suggestion.
 */
export function ViolationItem({
  violation,
  travelerNames,
}: {
  violation: ViolationView;
  /** Already resolved from affectedTravelers — this component stays presentation-only. */
  travelerNames: string[];
}) {
  const style = SEVERITY_STYLES[violation.severity];

  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-md border-l-4 bg-muted/40 px-3 py-2 text-sm",
        style.borderClassName,
      )}
      data-violation-rule={violation.ruleId}
      data-violation-severity={violation.severity}
    >
      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge severity={violation.severity} />
        <span className="font-mono text-xs text-muted-foreground">
          {violation.ruleId}
        </span>
        {travelerNames.length > 0 && (
          <span className="text-xs text-muted-foreground">
            {travelerNames.join(", ")}
          </span>
        )}
      </div>
      <p className="text-foreground">{violation.message}</p>
      {violation.suggestion && (
        <p className="text-xs text-muted-foreground italic">
          {violation.suggestion}
        </p>
      )}
    </div>
  );
}
