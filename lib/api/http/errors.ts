import { z } from "zod";
import type { components } from "@/lib/api/generated/schema";

type GeneratedErrorBody = components["schemas"]["ErrorResponseDto"];

/**
 * The body a cadence-api error carries: `{ error, code?, field? }`. `code` is
 * the stable reason to branch on (the web's table of them is
 * `error-messages.ts`), `field` the request-body path of the input at fault
 * (`schedule.start.location.iataCode`). `error` is the human text: shown only
 * as a last resort, NEVER parsed.
 *
 * `code` is a plain string here on purpose: a code a newer API adds must not
 * make the whole body unreadable (a Zod enum would), it just falls back to
 * `error`. The check below keeps this type compatible with the generated one.
 */
export interface ApiErrorBody {
  error: string;
  code?: string;
  field?: string;
}

// If the generated body ever stops being assignable to ApiErrorBody, the
// contract changed shape and this line breaks the build.
const contractCheck: (body: GeneratedErrorBody) => ApiErrorBody = (body) =>
  body;
void contractCheck;

const apiErrorBodySchema = z.object({
  error: z.string(),
  code: z.string().optional(),
  field: z.string().optional(),
});

/**
 * What went wrong, as the UI needs to tell it apart. Each kind is one HTTP
 * status the API documents (see openapi/cadence-api.json), plus two kinds for
 * failures that never produced an API answer.
 */
export type ApiErrorKind =
  | "unauthorized" // 401 — no/expired/invalid session (also: wrong credentials)
  | "forbidden" // 403
  | "not_found" // 404 — also what a hidden (not-yours) record returns
  | "conflict" // 409
  | "unprocessable" // 422 — valid shape, unresolvable content (e.g. unknown IATA)
  | "rate_limited" // 429
  | "network" // the request never reached the API (offline, refused, CORS)
  | "other"; // any other status (400, 5xx, ...), or an unreadable answer

export function kindForStatus(status: number): ApiErrorKind {
  switch (status) {
    case 401:
      return "unauthorized";
    case 403:
      return "forbidden";
    case 404:
      return "not_found";
    case 409:
      return "conflict";
    case 422:
      return "unprocessable";
    case 429:
      return "rate_limited";
    default:
      return "other";
  }
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  /** HTTP status, or 0 when no HTTP response exists (`network`, unreadable). */
  readonly status: number;
  /** The API's own error body, when the answer had the documented shape. */
  readonly body: ApiErrorBody | undefined;

  constructor(init: {
    kind: ApiErrorKind;
    status: number;
    message: string;
    body?: ApiErrorBody | undefined;
    cause?: unknown;
  }) {
    super(init.message, { cause: init.cause });
    this.name = "ApiError";
    this.kind = init.kind;
    this.status = init.status;
    this.body = init.body;
  }

  /** From a non-2xx answer; `rawBody` is whatever openapi-fetch parsed. */
  static fromResponse(status: number, rawBody: unknown): ApiError {
    const parsed = apiErrorBodySchema.safeParse(rawBody);
    const body: ApiErrorBody | undefined = parsed.success
      ? {
          error: parsed.data.error,
          ...(parsed.data.code === undefined ? {} : { code: parsed.data.code }),
          ...(parsed.data.field === undefined
            ? {}
            : { field: parsed.data.field }),
        }
      : undefined;
    return new ApiError({
      kind: kindForStatus(status),
      status,
      message: body?.error ?? `Request failed (HTTP ${status})`,
      body,
    });
  }

  /** The request never produced an answer (fetch threw a TypeError). */
  static network(cause: unknown): ApiError {
    return new ApiError({
      kind: "network",
      status: 0,
      message: "Could not reach the API",
      cause,
    });
  }

  /** Anything else thrown while making or reading the request. */
  static unexpected(cause: unknown): ApiError {
    return new ApiError({
      kind: "other",
      status: 0,
      message: "Unexpected failure talking to the API",
      cause,
    });
  }
}
