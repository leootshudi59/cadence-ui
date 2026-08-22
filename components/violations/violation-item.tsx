import { cn } from "@/lib/utils";
import type { Violation } from "@/lib/api/types";
import { SeverityBadge } from "./severity-badge";
import { SEVERITY_STYLES } from "./severity-style";

export function ViolationItem({
  violation,
  travelerNames,
}: {
  violation: Violation;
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
    >
      <div className="flex items-center gap-2">
        <SeverityBadge severity={violation.severity} />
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
