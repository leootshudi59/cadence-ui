"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import {
  AuthCard,
  AuthCardSkeleton,
  AuthField,
  FormError,
  FormNotice,
} from "@/components/auth/auth-card";
import { useRedirectIfAuthenticated } from "@/components/auth/use-redirect-if-authenticated";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { resend, verify } from "@/lib/session/client";
import { authErrorMessage } from "@/lib/session/messages";
import {
  beginVerification,
  getPendingVerification,
  getServerPendingVerification,
  secondsUntilResend,
  subscribePendingVerification,
} from "@/lib/session/pending-verification";
import {
  resendBodySchema,
  verifySchema,
  type VerifyFormValues,
} from "@/lib/session/schemas";

export function VerifyForm() {
  const status = useRedirectIfAuthenticated();
  const pending = useSyncExternalStore(
    subscribePendingVerification,
    getPendingVerification,
    getServerPendingVerification,
  );

  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  // The resend cooldown, visible as a countdown on the button. The deadline
  // lives in the pending-verification store; this only re-reads it each second.
  const [secondsLeft, setSecondsLeft] = useState(() =>
    secondsUntilResend(getPendingVerification()),
  );
  useEffect(() => {
    const timer = setInterval(
      () => setSecondsLeft(secondsUntilResend(getPendingVerification())),
      1000,
    );
    return () => clearInterval(timer);
  }, []);

  // The address is known when we arrive from /signup; after a reload it is
  // not (memory only), and the page asks for it.
  const knownEmail = pending.email;

  const form = useForm<VerifyFormValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: { email: knownEmail ?? "", code: "" },
  });

  async function onSubmit(values: VerifyFormValues) {
    setFormError(null);
    setNotice(null);
    try {
      // On success the session is set, and the redirect above takes over.
      await verify(values);
    } catch (error) {
      setFormError(authErrorMessage(error, "verify"));
      form.resetField("code");
    }
  }

  async function onResend() {
    setFormError(null);
    setNotice(null);
    const parsed = resendBodySchema.safeParse({
      email: form.getValues("email"),
    });
    if (!parsed.success) {
      form.setError("email", {
        message:
          parsed.error.issues[0]?.message ?? "Enter a valid email address",
      });
      return;
    }

    setResending(true);
    try {
      await resend(parsed.data);
      beginVerification(parsed.data.email);
      setSecondsLeft(secondsUntilResend(getPendingVerification()));
      // The API answers 202 whether or not the address exists: so does this.
      setNotice("If that address can receive a code, a new one is on its way.");
    } catch (error) {
      setFormError(authErrorMessage(error, "resend"));
    } finally {
      setResending(false);
    }
  }

  if (status !== "unauthenticated") return <AuthCardSkeleton />;

  const coolingDown = secondsLeft > 0;

  return (
    <AuthCard
      title="Enter your code"
      description={
        knownEmail
          ? `If ${knownEmail} can be registered, we have emailed it a code.`
          : "Enter the address you signed up with and the code we emailed."
      }
      footer={
        <Link
          href="/login"
          className="font-medium text-primary-700 underline-offset-4 hover:underline"
        >
          Back to sign in
        </Link>
      }
    >
      <Form {...form}>
        <form
          onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
          noValidate
          className="flex flex-col gap-4"
        >
          {formError ? <FormError>{formError}</FormError> : null}
          {notice ? <FormNotice>{notice}</FormNotice> : null}
          {knownEmail ? null : (
            <AuthField
              control={form.control}
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
            />
          )}
          <AuthField
            control={form.control}
            name="code"
            label="Code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={10}
            autoFocus
          />
          <Button
            type="submit"
            className="h-9 w-full"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting ? "Verifying…" : "Verify"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-9 w-full"
            disabled={coolingDown || resending}
            onClick={() => void onResend()}
            data-resend-seconds={secondsLeft}
          >
            {resending
              ? "Sending…"
              : coolingDown
                ? `Resend code (${secondsLeft}s)`
                : "Resend code"}
          </Button>
        </form>
      </Form>
    </AuthCard>
  );
}
