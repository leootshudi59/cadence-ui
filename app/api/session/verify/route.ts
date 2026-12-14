import type { NextRequest } from "next/server";
import { verifyBodySchema } from "@/lib/session/schemas";
import { apiVerify } from "@/lib/session/server/api";
import { sessionJson } from "@/lib/session/server/respond";
import { handleSessionRoute, readBody } from "@/lib/session/server/route";

// The emailed code confirms the account and signs it in: same answer and
// cookie as login. A wrong, expired or used code is the API's generic 401.
export function POST(request: NextRequest) {
  return handleSessionRoute(request, async () => {
    const { email, code } = await readBody(request, verifyBodySchema);
    return sessionJson(await apiVerify(email, code));
  });
}
