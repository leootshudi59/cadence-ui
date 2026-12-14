import type { NextRequest } from "next/server";
import { loginBodySchema } from "@/lib/session/schemas";
import { apiLogin } from "@/lib/session/server/api";
import { sessionJson } from "@/lib/session/server/respond";
import { handleSessionRoute, readBody } from "@/lib/session/server/route";

// POST only: no other method is exported, so Next answers 405 to the rest.
// On success the refresh token goes into the httpOnly cookie and the browser
// receives { accessToken, expiresAt, user }.
export function POST(request: NextRequest) {
  return handleSessionRoute(request, async () => {
    const { email, password } = await readBody(request, loginBodySchema);
    return sessionJson(await apiLogin(email, password));
  });
}
