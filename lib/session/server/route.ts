import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { serverEnv } from "@/src/env/server";
import { InvalidRequestError, errorResponse, json } from "./respond";

// The shared frame of every route handler in app/api/session/*: POST only
// (a route file that exports nothing else answers 405 to the rest), a
// same-origin check, no caching, and no logging of anything a request carries.

/**
 * CSRF defence. The browser sets `Origin` on every cross-origin request and
 * on every same-origin POST, and a page cannot forge it. A POST whose Origin
 * is absent or is not this app's own origin is refused before any work, so
 * another site can neither log a visitor in as someone else nor sign them out.
 * (The refresh cookie is also SameSite=Strict, the second layer.)
 */
function isOwnOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin === request.nextUrl.origin;
}

export async function handleSessionRoute(
  request: NextRequest,
  run: () => Promise<NextResponse>,
): Promise<NextResponse> {
  if (!isOwnOrigin(request)) return json({ error: "Forbidden" }, 403);
  try {
    return await run();
  } catch (error) {
    return errorResponse(error);
  }
}

/** Reads and validates a JSON body; anything else is an InvalidRequestError. */
export async function readBody<TSchema extends z.ZodType>(
  request: NextRequest,
  schema: TSchema,
): Promise<z.output<TSchema>> {
  const raw: unknown = await request.json().catch(() => undefined);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new InvalidRequestError();
  return parsed.data;
}

/** The base URL the SERVER uses to reach cadence-api. */
export const apiBaseUrl: string = serverEnv.NEXT_PUBLIC_API_URL;
