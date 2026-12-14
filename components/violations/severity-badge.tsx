import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ViolationSeverity } from "@/lib/api/http/adapters/booking";
import { SEVERITY_STYLES } from "./severity-style";

export function SeverityBadge({
  severity,
  count,
  className,
}: {
  severity: ViolationSeverity;
  /** When set, renders "N Label" (e.g. "2 Blocking") instead of just the label. */
  count?: number | undefined;
  className?: string | undefined;
}) {
  const style = SEVERITY_STYLES[severity];
  const Icon = style.icon;

  return (
    <Badge className={cn(style.badgeClassName, className)}>
      <Icon />
      {count !== undefined ? `${count} ${style.label}` : style.label}
    </Badge>
  );
}
