import { Duration } from "luxon";
import type { Instant } from "./instant";

/** The elapsed time between two instants (e.g. a connection window). */
export function durationBetween(start: Instant, end: Instant): Duration {
  return end.diff(start);
}

/** A human-readable duration, e.g. "2 hr, 15 min". */
export function formatDuration(duration: Duration): string {
  return duration.rescale().toHuman({ unitDisplay: "short" });
}
