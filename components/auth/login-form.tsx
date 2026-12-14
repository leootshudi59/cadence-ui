"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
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
import { login } from "@/lib/session/client";
import { authErrorMessage } from "@/lib/session/messages";
import { loginSchema, type LoginFormValues } from "@/lib/session/schemas";

export function LoginForm() {
  const status = useRedirectIfAuthenticated();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginFormValues) {
    setFormError(null);
    try {
      // On success the session is set, and the redirect above takes over.
      await login(values);
    } catch (error) {
      setFormError(authErrorMessage(error, "login"));
      form.resetField("password");
    }
  }

  if (status !== "unauthenticated") return <AuthCardSkeleton />;

  return (
    <AuthCard
      title="Sign in"
      description="Welcome back. Sign in to see your trips."
      footer={
        <span>
          No account yet?{" "}
          <Link
            href="/signup"
            className="font-medium text-primary-700 underline-offset-4 hover:underline"
          >
            Create one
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
            autoComplete="current-password"
          />
          <Button
            type="submit"
            className="h-9 w-full"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </Form>
    </AuthCard>
  );
}
