import { ApiError } from "./errors";

/**
 * openapi-fetch never throws on an HTTP error: it resolves `{ data, response }`
 * on success and `{ error, response }` otherwise. This is the one place that
 * turns that pair into "the data, or a thrown ApiError", so callers (TanStack
 * Query's queryFn / mutationFn) just await it and let the query layer see the
 * failure.
 *
 *   const trips = await unwrap(apiClient.GET("/trips", { signal }));
 *
 * An aborted request (TanStack cancelling a stale query) is re-thrown as is:
 * it is not an API failure.
 */
export async function unwrap<TData, TError>(
  request: Promise<
    | { data: TData; error?: never; response: Response }
    | { data?: never; error: TError; response: Response }
  >,
): Promise<TData> {
  let result;
  try {
    result = await request;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    // fetch() rejects with a TypeError when no answer came back at all
    // (connection refused, DNS failure, offline, or a CORS block).
    throw error instanceof TypeError
      ? ApiError.network(error)
      : ApiError.unexpected(error);
  }

  // Presence of the `error` KEY is what tells failure from success, not its
  // value: openapi-fetch returns `{ error: undefined, response }` for a
  // failure with an empty body (e.g. a bodyless 502), so `error !== undefined`
  // would let it through. `response.ok` is the second, documented signal.
  if ("error" in result || !result.response.ok) {
    throw ApiError.fromResponse(result.response.status, result.error);
  }
  return result.data;
}
