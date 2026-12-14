import { z } from "zod";
import type { components } from "@/lib/api/generated/schema";
import {
  EMAIL_CODE_PATTERN,
  SIGNUP_PASSWORD_MAX_BYTES,
  SIGNUP_PASSWORD_MIN_LENGTH,
} from "./config";

// One set of rules for the forms AND the route handlers, mirroring the
// bounds in the generated contract (openapi/cadence-api.json): the browser
// gives instant feedback, the handler refuses anything that skipped it, and
// the API stays the real authority.

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address")
  .max(320, "That email address is too long")
  .pipe(z.email({ error: "Enter a valid email address" }));

// Counted in BYTES, like the API: one character can be several bytes, and
// the API's password hashing (bcrypt) refuses anything past 72.
const newPassword = z
  .string()
  .min(
    SIGNUP_PASSWORD_MIN_LENGTH,
    `Use at least ${SIGNUP_PASSWORD_MIN_LENGTH} characters`,
  )
  .refine(
    (value) =>
      new TextEncoder().encode(value).length <= SIGNUP_PASSWORD_MAX_BYTES,
    `Use at most ${SIGNUP_PASSWORD_MAX_BYTES} bytes (a few characters can take several)`,
  );

const code = z
  .string()
  .trim()
  .regex(EMAIL_CODE_PATTERN, "Enter the digits from the email");

// --- forms (browser) -------------------------------------------------------

export const loginSchema = z.object({
  email,
  password: z
    .string()
    .min(1, "Enter your password")
    .max(1024, "That password is too long"),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const signupSchema = z
  .object({
    email,
    password: newPassword,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    error: "The two passwords do not match",
  });
export type SignupFormValues = z.infer<typeof signupSchema>;

export const verifySchema = z.object({ email, code });
export type VerifyFormValues = z.infer<typeof verifySchema>;

// --- request bodies (route handlers) --------------------------------------
// Strict: an unknown key is a bad request, not silently dropped.

export const loginBodySchema = z.strictObject({
  email,
  password: z.string().min(1).max(1024),
});
export const signupBodySchema = z.strictObject({
  email,
  password: newPassword,
});
export const verifyBodySchema = z.strictObject({ email, code });
export const resendBodySchema = z.strictObject({ email });

export type LoginBody = z.infer<typeof loginBodySchema>;
export type SignupBody = z.infer<typeof signupBodySchema>;
export type VerifyBody = z.infer<typeof verifyBodySchema>;
export type ResendBody = z.infer<typeof resendBodySchema>;

// --- what the route handlers answer ---------------------------------------

/**
 * The session as the browser may see it: cadence-api's session MINUS the
 * refresh token, which only ever travels in the httpOnly cookie.
 */
export type SessionResponse = Omit<
  components["schemas"]["AuthSessionResponseDto_Output"],
  "refreshToken"
>;

// `satisfies` ties this runtime check to the generated type: if the API's
// session shape changes, regenerating the contract breaks this line.
export const sessionResponseSchema = z.strictObject({
  accessToken: z.string().min(1),
  expiresAt: z.string().min(1),
  user: z.strictObject({ id: z.string().min(1), email: z.string() }),
}) satisfies z.ZodType<SessionResponse>;

export type Session = z.infer<typeof sessionResponseSchema>;
export type SessionUser = Session["user"];
