import type { TravelerProfile } from "./api/types";

export type AggregationMode = "MIN" | "MAX" | "ANY";

// Mirrors cadence-api's src/domain/engine/aggregate.ts aggregateGroupConstraint
// field-for-field (PRODUCT.md feature 3's three group-aggregation modes) so
// the two can be diffed for parity. This is a temporary duplicate: once
// cadence-api is reachable, the real calculation moves server-side and this
// file is replaced by an API call, per the plan in CADENCE.md.
export function aggregateGroupConstraint(
  mode: "MIN" | "MAX",
  values: number[],
): number;
export function aggregateGroupConstraint(
  mode: "ANY",
  values: boolean[],
): boolean;
export function aggregateGroupConstraint(
  mode: AggregationMode,
  values: number[] | boolean[],
): number | boolean {
  switch (mode) {
    case "MIN":
      return Math.min(...(values as number[]));
    case "MAX":
      return Math.max(...(values as number[]));
    case "ANY":
      return (values as boolean[]).some(Boolean);
  }
}

function parseTimeToMinutes(time: string): number {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function formatMinutesAsTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export interface GroupConstraints {
  /** MIN across every profile that defines one — undefined if none do. */
  maxWalkKmPerDay?: number | undefined;
  /** MAX across every profile that defines one, formatted back to "HH:mm". */
  earliestWakeTime?: string | undefined;
  /** MAX across every profile that defines one. */
  afternoonBreakMinutes?: number | undefined;
  /** ANY traveler in the group uses a wheelchair. */
  anyWheelchair: boolean;
  /** ANY traveler in the group has at least one allergy. */
  anyAllergies: boolean;
}

/**
 * The group-level view of a set of individual constraints — e.g. "the group
 * can walk at most 3 km/day" because that's the strictest member's limit,
 * even though the other two could each walk further alone. A profile that
 * doesn't define a given field is simply excluded from that field's
 * aggregation rather than treated as 0/false, so one traveler's missing data
 * never silently tightens (or loosens) the whole group's limit.
 */
export function aggregateGroupConstraints(
  profiles: TravelerProfile[],
): GroupConstraints {
  const walkLimits = profiles
    .map((profile) => profile.maxWalkKmPerDay)
    .filter((value): value is number => value !== undefined);
  const wakeTimes = profiles
    .map((profile) => profile.earliestWakeTime)
    .filter((value): value is string => value !== undefined);
  const breaks = profiles
    .map((profile) => profile.afternoonBreakMinutes)
    .filter((value): value is number => value !== undefined);

  return {
    maxWalkKmPerDay:
      walkLimits.length > 0
        ? aggregateGroupConstraint("MIN", walkLimits)
        : undefined,
    earliestWakeTime:
      wakeTimes.length > 0
        ? formatMinutesAsTime(
            aggregateGroupConstraint("MAX", wakeTimes.map(parseTimeToMinutes)),
          )
        : undefined,
    afternoonBreakMinutes:
      breaks.length > 0 ? aggregateGroupConstraint("MAX", breaks) : undefined,
    anyWheelchair: aggregateGroupConstraint(
      "ANY",
      profiles.map((profile) => profile.wheelchair),
    ),
    anyAllergies: aggregateGroupConstraint(
      "ANY",
      profiles.map((profile) => profile.allergies.length > 0),
    ),
  };
}
