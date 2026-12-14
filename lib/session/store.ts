import type { Session, SessionUser } from "./schemas";

// The session, held in MEMORY ONLY. The access token lives in this module's
// variable and nowhere else: never localStorage, sessionStorage, IndexedDB, a
// cookie or a global on `window`. A reload empties it, and the app restores it
// through POST /api/session/refresh (the httpOnly cookie does the work).
//
// A plain module-level store (not React state) because the openapi-fetch
// middleware, which is not a component, has to read the token. React reads it
// through useSyncExternalStore (components/auth/auth-provider.tsx).
//
// It is only ever written from browser code (event handlers, effects,
// middleware callbacks): never during server rendering, where a module-level
// variable would be shared between requests.

export type SessionState =
  | { readonly status: "loading" }
  | { readonly status: "unauthenticated" }
  | {
      readonly status: "authenticated";
      readonly accessToken: string;
      /** When the access token stops being valid, a UTC ISO-8601 instant. */
      readonly expiresAt: string;
      readonly user: SessionUser;
    };

const LOADING: SessionState = { status: "loading" };
const UNAUTHENTICATED: SessionState = { status: "unauthenticated" };

let state: SessionState = LOADING;
const listeners = new Set<() => void>();

function publish(next: SessionState): void {
  state = next;
  for (const listener of listeners) listener();
}

export function getSessionSnapshot(): SessionState {
  return state;
}

/** What server rendering (and hydration) sees: always "not resolved yet". */
export function getServerSessionSnapshot(): SessionState {
  return LOADING;
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setSession(session: Session): void {
  publish({
    status: "authenticated",
    accessToken: session.accessToken,
    expiresAt: session.expiresAt,
    user: session.user,
  });
}

export function clearSession(): void {
  if (state.status !== "unauthenticated") publish(UNAUTHENTICATED);
}

export function getAccessToken(): string | null {
  return state.status === "authenticated" ? state.accessToken : null;
}

export function userIdOf(snapshot: SessionState): string | null {
  return snapshot.status === "authenticated" ? snapshot.user.id : null;
}
