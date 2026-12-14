import { ApiError } from "./errors";

/**
 * Retry policy of the data queries: a network blip or a 5xx is retried twice
 * (TanStack's default backoff), but a 4xx is an ANSWER (401 was already
 * refreshed and replayed by the session middleware, 404 is "not there", 422 is
 * "invalid"), so it surfaces at once instead of hiding behind retries.
 */
export function retryTransientOnly(
  failureCount: number,
  error: Error,
): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false;
  }
  return failureCount < 2;
}
