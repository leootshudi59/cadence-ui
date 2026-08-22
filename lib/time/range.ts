import { fromLocal } from "./instant";
import type { Instant } from "./instant";

/**
 * Every calendar day from start to end (inclusive), at local midnight in
 * the given zone. Used to walk a trip's date range day by day — including
 * days with nothing booked, which is exactly the kind of gap the product
 * needs to surface.
 */
export function eachDayBetween(
  startDate: string,
  endDate: string,
  ianaZone: string,
): Instant[] {
  const end = fromLocal({ local: `${endDate}T00:00:00`, ianaZone });
  const days: Instant[] = [];

  let cursor = fromLocal({ local: `${startDate}T00:00:00`, ianaZone });
  while (cursor.toMillis() <= end.toMillis()) {
    days.push(cursor);
    cursor = cursor.plus({ days: 1 });
  }

  return days;
}
