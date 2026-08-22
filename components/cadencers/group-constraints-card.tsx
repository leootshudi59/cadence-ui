import {
  AlarmClock,
  Coffee,
  Footprints,
  TriangleAlert,
  Accessibility,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import type { GroupConstraints } from "@/lib/travelers";

/**
 * The group aggregate for a trip's travelers — MIN/MAX/ANY per PRODUCT.md
 * feature 3, computed by lib/travelers.aggregateGroupConstraints. Always
 * shown separately from any individual profile: the whole point is that a
 * group limit can be stricter than every single traveler expects.
 */
export function GroupConstraintsCard({
  constraints,
  missingProfileNames,
}: {
  constraints: GroupConstraints;
  /** Travelers in this trip with no profile on file — excluded from the aggregate, never silently. */
  missingProfileNames: string[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Group constraints</CardTitle>
        <CardDescription>
          The strictest limit across everyone on this trip, not any one
          person&apos;s own.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 text-sm">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Footprints className="size-3.5" />
          {constraints.maxWalkKmPerDay !== undefined
            ? `Group max ${constraints.maxWalkKmPerDay} km/day (MIN)`
            : "No walking limit set for anyone on this trip"}
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <AlarmClock className="size-3.5" />
          {constraints.earliestWakeTime
            ? `No wake before ${constraints.earliestWakeTime} (MAX)`
            : "No wake-time preference set for anyone on this trip"}
        </div>
        {constraints.afternoonBreakMinutes !== undefined && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Coffee className="size-3.5" />
            {constraints.afternoonBreakMinutes} min afternoon break (MAX)
          </div>
        )}
        {constraints.anyWheelchair && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Accessibility className="size-3.5" />
            At least one wheelchair user on this trip (ANY)
          </div>
        )}
        {constraints.anyAllergies && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <TriangleAlert className="size-3.5" />
            At least one allergy to plan around (ANY)
          </div>
        )}

        {missingProfileNames.length > 0 && (
          <p className="mt-1 rounded-md bg-muted/40 px-2 py-1.5 text-xs text-muted-foreground">
            Excluded from this aggregate — no profile on file:{" "}
            {missingProfileNames.join(", ")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
