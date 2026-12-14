import type { NextRequest } from "next/server";
import { resendBodySchema } from "@/lib/session/schemas";
import { apiResend } from "@/lib/session/server/api";
import { json } from "@/lib/session/server/respond";
import { handleSessionRoute, readBody } from "@/lib/session/server/route";

// Always 202, like the API: it never says whether the address exists.
export function POST(request: NextRequest) {
  return handleSessionRoute(request, async () => {
    const { email } = await readBody(request, resendBodySchema);
    await apiResend(email);
    return json({ status: "verification_sent" }, 202);
  });
}
