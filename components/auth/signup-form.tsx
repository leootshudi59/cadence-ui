"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  AuthCard,
  AuthCardSkeleton,
  AuthField,
  FormError,
} from "@/components/auth/auth-card";
import { useRedirectIfAuthenticated } from "@/components/auth/use-redirect-if-authenticated";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { signup } from "@/lib/session/client";
import { authErrorMessage } from "@/lib/session/messages";
import { beginVerification } from "@/lib/session/pending-verification";
import { signupSchema, type SignupFormValues } from "@/lib/session/schemas";

export function SignupForm() {
  const status = useRedirectIfAuthenticated();
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });

  async function onSubmit(values: SignupFormValues) {
    setFormError(null);
    try {
      await signup({ email: values.email, password: values.password });
      // The API answers 202 whether or not the address was free, so this
      // screen moves on the same way in both cases and says nothing about
      // whether an account exists.
      beginVerification(values.email);
      router.push("/signup/verify");
    } catch (error) {
      setFormError(authErrorMessage(error, "signup"));
      form.resetField("password");
      form.resetField("confirmPassword");
    }
  }

  if (status !== "unauthenticated") return <AuthCardSkeleton />;

  return (
    <AuthCard
      title="Create your account"
      description="We will email you a code to confirm your address."
      footer={
        <span>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-primary-700 underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </span>
      }
    >
      <Form {...form}>
        <form
          onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
          noValidate
          className="flex flex-col gap-4"
        >
          {formError ? <FormError>{formError}</FormError> : null}
          <AuthField
            control={form.control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            autoFocus
          />
          <AuthField
            control={form.control}
            name="password"
            label="Password"
            type="password"
            autoComplete="new-password"
          />
          <AuthField
            control={form.control}
            name="confirmPassword"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
          />
          <Button
            type="submit"
            className="h-9 w-full"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting
              ? "Creating account…"
              : "Create account"}
          </Button>
        </form>
      </Form>
    </AuthCard>
  );
}
