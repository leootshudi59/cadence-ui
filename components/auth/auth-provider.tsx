"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { LOGIN_PATH } from "@/lib/session/config";
import { refreshSession, restoreSession } from "@/lib/session/client";
import {
  getServerSessionSnapshot,
  getSessionSnapshot,
  subscribeSession,
  userIdOf,
} from "@/lib/session/store";
import { fromIso, now } from "@/lib/time";

// How long before the access token expires the client renews it. The refresh
// cookie dies together with the access token (its max-age comes from the
// API's `expiresAt`, lib/session/server/cookies.ts), so waiting for a 401
// would find the cookie already gone: the renewal has to happen BEFORE expiry.
// Five minutes also leaves room for a background tab's throttled timers.
const REFRESH_LEAD_MS = 5 * 60 * 1000;
const MIN_DELAY_MS = 1_000;
const MAX_DELAY_MS = 2 ** 31 - 1; // setTimeout's ceiling
const RETRY_DELAY_MS = 30_000; // after a transient failure (503, offline)

function msUntil(isoInstant: string): number {
  return fromIso(isoInstant, "utc").diff(now("utc")).as("milliseconds");
}

/**
 * Owns the session's life in the browser:
 *  1. on load, restores it once through POST /api/session/refresh (the
 *     httpOnly cookie is the credential; memory starts empty after a reload);
 *  2. keeps it alive by renewing the access token shortly before it expires
 *     (and when a hidden tab becomes visible again);
 *  3. when a signed-in session ends or the user changes, clears the whole
 *     TanStack Query cache, so one user's data is never shown to the next,
 *     and sends the user to /login if the session ended.
 *
 * The token itself is not here: it lives in lib/session/store.ts, memory only.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();

  const snapshot = useSyncExternalStore(
    subscribeSession,
    getSessionSnapshot,
    getServerSessionSnapshot,
  );
  const expiresAt =
    snapshot.status === "authenticated" ? snapshot.expiresAt : null;

  // 1. Restore on load. restoreSession() runs at most once, so React's double
  // mount in development does not fire two refreshes.
  useEffect(() => {
    restoreSession();
  }, []);

  // 3. Cache hygiene and the redirect. A subscription, not a render-time
  // comparison, so it sees every transition, including A -> B.
  useEffect(() => {
    let previousUserId = userIdOf(getSessionSnapshot());
    return subscribeSession(() => {
      const nextUserId = userIdOf(getSessionSnapshot());
      if (previousUserId !== null && nextUserId !== previousUserId) {
        void queryClient.cancelQueries();
        queryClient.clear();
        if (nextUserId === null) router.replace(LOGIN_PATH);
      }
      previousUserId = nextUserId;
    });
  }, [queryClient, router]);

  // 2. Renew before expiry; keep trying while the failure is only transient.
  useEffect(() => {
    if (expiresAt === null) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const renew = () => {
      void refreshSession().then((result) => {
        if (!cancelled && !result.ok && result.reason === "unavailable") {
          timer = setTimeout(renew, RETRY_DELAY_MS);
        }
      });
    };

    const remaining = msUntil(expiresAt);
    const lead = Math.min(REFRESH_LEAD_MS, remaining / 2);
    timer = setTimeout(
      renew,
      Math.min(MAX_DELAY_MS, Math.max(MIN_DELAY_MS, remaining - lead)),
    );

    // A laptop that slept or a tab that was hidden may have missed the timer.
    const onVisible = () => {
      if (
        document.visibilityState === "visible" &&
        msUntil(expiresAt) <= REFRESH_LEAD_MS
      ) {
        renew();
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [expiresAt]);

  return children;
}
