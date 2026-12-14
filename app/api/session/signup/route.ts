import type { NextRequest } from "next/server";
import { signupBodySchema } from "@/lib/session/schemas";
import { apiSignup } from "@/lib/session/server/api";
import { json } from "@/lib/session/server/respond";
import { handleSessionRoute, readBody } from "@/lib/session/server/route";

// The API always answers 202, whether or not the address was free, so this
// answers the same fixed body: nothing here can reveal an existing account.
export function POST(request: NextRequest) {
  return handleSessionRoute(request, async () => {
    const { email, password } = await readBody(request, signupBodySchema);
    await apiSignup(email, password);
    return json({ status: "verification_sent" }, 202);
  });
}
