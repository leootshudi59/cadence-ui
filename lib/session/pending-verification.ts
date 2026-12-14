import { now } from "@/lib/time";
import { RESEND_COOLDOWN_SECONDS } from "./config";

// Carries the address from /signup to /signup/verify, and the resend
// cooldown with it, in MEMORY ONLY: not in the URL (it would reach logs and
// history), not in storage. A reload of the verify page loses it, and the
// page then simply asks for the address again.

export interface PendingVerification {
  readonly email: string | null;
  /** Epoch milliseconds (Luxon, never the global Date) of the next allowed resend. */
  readonly resendAvailableAtMs: number;
}

const EMPTY: PendingVerification = { email: null, resendAvailableAtMs: 0 };
let state: PendingVerification = EMPTY;
const listeners = new Set<() => void>();

function publish(next: PendingVerification): void {
  state = next;
  for (const listener of listeners) listener();
}

function cooldownEnd(): number {
  return now("utc").toMillis() + RESEND_COOLDOWN_SECONDS * 1000;
}

export function getPendingVerification(): PendingVerification {
  return state;
}

export function getServerPendingVerification(): PendingVerification {
  return EMPTY;
}

export function subscribePendingVerification(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * A code was just requested for `email` (sign-up or resend): remember the
 * address and (re)start the cooldown.
 */
export function beginVerification(email: string): void {
  publish({ email, resendAvailableAtMs: cooldownEnd() });
}

export function secondsUntilResend(pending: PendingVerification): number {
  const remainingMs = pending.resendAvailableAtMs - now("utc").toMillis();
  return Math.max(0, Math.ceil(remainingMs / 1000));
}
