import { DateTime } from "luxon";

/** A point in time, always carrying the IANA zone it was constructed in. */
export type Instant = DateTime;

/**
 * Builds an Instant from a local wall-clock time plus the place's IANA
 * zone — e.g. a booking's departure time as printed on the ticket, which is
 * local to the airport, not to whoever is looking at the screen.
 */
export function fromLocal({
  local,
  ianaZone,
}: {
  local: string;
  ianaZone: string;
}): Instant {
  const instant = DateTime.fromISO(local, { zone: ianaZone });
  if (!instant.isValid) {
    throw new Error(
      `Invalid local instant "${local}" in zone "${ianaZone}": ${instant.invalidReason}`,
    );
  }
  return instant;
}

/** The current instant, expressed in the given IANA zone. */
export function now(ianaZone: string): Instant {
  return DateTime.now().setZone(ianaZone);
}

/**
 * Builds an Instant from a stored ISO instant (e.g. `uploadedAt`/`createdAt`
 * fields, always written via `now("utc").toISO()`), expressed in the given
 * IANA zone — unlike fromLocal, the string already carries its own offset.
 */
export function fromIso(iso: string, ianaZone: string): Instant {
  const instant = DateTime.fromISO(iso, { zone: ianaZone });
  if (!instant.isValid) {
    throw new Error(
      `Invalid ISO instant "${iso}" in zone "${ianaZone}": ${instant.invalidReason}`,
    );
  }
  return instant;
}

/**
 * The viewer's own IANA zone (via the Intl API, not Date). Every other zone
 * in this app names a *place* — a booking's own zone, a trip's destination
 * zone — because events belong to where they happen. "What day is it right
 * now" is the one question that instead belongs to whoever is looking at
 * the screen, e.g. a calendar's today marker. Never use this for a
 * booking's or trip's own dates.
 */
export function browserZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
