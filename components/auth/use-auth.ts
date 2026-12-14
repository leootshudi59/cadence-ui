"use client";

import { useSyncExternalStore } from "react";
import type { SessionUser } from "@/lib/session/schemas";
import {
  getServerSessionSnapshot,
  getSessionSnapshot,
  subscribeSession,
} from "@/lib/session/store";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export interface Auth {
  status: AuthStatus;
  /** Set only while `status` is "authenticated". */
  user: SessionUser | null;
}

/**
 * Who is signed in, for components. It deliberately exposes the status and
 * the user and NOTHING else: the access token stays inside lib/session, read
 * only by the API client's middleware, so no component can leak or persist it.
 */
export function useAuth(): Auth {
  const snapshot = useSyncExternalStore(
    subscribeSession,
    getSessionSnapshot,
    getServerSessionSnapshot,
  );
  return snapshot.status === "authenticated"
    ? { status: "authenticated", user: snapshot.user }
    : { status: snapshot.status, user: null };
}
