import createClient from "openapi-fetch";
import { clientEnv } from "@/src/env/client";
import type { paths } from "@/lib/api/generated/schema";
import { sessionMiddleware } from "@/lib/session/middleware";

/**
 * The one HTTP client for cadence-api, typed end to end from the generated
 * contract (`pnpm gen:api`): paths, params, bodies and responses are all
 * checked at compile time. The base URL comes from the Zod-validated client
 * env — never read `process.env` directly here.
 *
 * Authenticated since step 48: the session middleware adds the in-memory
 * access token as `Authorization: Bearer ...` and, on a 401, refreshes once
 * and replays the request once (lib/session/middleware.ts). It never touches
 * the /auth routes: signing in and out goes through the same-origin route
 * handlers (app/api/session/*), so the browser never sees the refresh token.
 *
 * Call it through `unwrap()` (./unwrap.ts) so failures become `ApiError`s.
 *
 * The mock layer in ../client.ts is separate and still feeds every screen
 * except /health.
 */
export const apiClient = createClient<paths>({
  baseUrl: clientEnv.NEXT_PUBLIC_API_URL,
});

apiClient.use(sessionMiddleware);
