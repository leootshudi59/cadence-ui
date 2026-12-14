import { ApiError } from "@/lib/api/http/errors";
import { SIGNUP_REJECTION_MESSAGES } from "./config";

export type AuthContext = "login" | "signup" | "verify" | "resend";

const TOO_MANY = "Too many attempts. Try again later.";
const UNAVAILABLE =
  "The service is temporarily unavailable. Try again in a moment.";
const OFFLINE = "Could not reach the server. Check your connection and retry.";
const GENERIC = "Something went wrong. Try again.";

/**
 * The text shown for a failed auth call. Deliberately blunt about WHAT failed
 * and silent about WHY: a wrong password and an unknown address read the same
 * (the API answers both with the same 401), and a sign-up never says whether
 * the address already has an account (the API answers 202 either way).
 */
export function authErrorMessage(error: unknown, context: AuthContext): string {
  if (!(error instanceof ApiError)) return GENERIC;

  switch (error.kind) {
    case "rate_limited":
      return TOO_MANY;
    case "network":
      return OFFLINE;
    case "unauthorized":
      if (context === "login") return "Incorrect email or password.";
      if (context === "verify") return "That code is incorrect or has expired.";
      return "Your session has ended. Sign in again.";
    default:
      break;
  }

  if (error.status === 503) return UNAVAILABLE;
  if (
    context === "signup" &&
    error.status === 400 &&
    error.body !== undefined &&
    SIGNUP_REJECTION_MESSAGES.includes(error.body.error)
  ) {
    return error.body.error;
  }
  return GENERIC;
}
