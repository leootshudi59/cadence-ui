"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, AuthField, FormError } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { ApiError } from "@/lib/api/http/errors";
import { useCompleteProfileMutation } from "@/lib/api/http/profile";
import {
  completeProfileSchema,
  resolveDisplayName,
  type CompleteProfileFormValues,
} from "@/lib/schemas/profile";
import { POST_LOGIN_PATH } from "@/lib/session/config";

function failureMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === "network") {
      return "Could not reach the server. Check your connection and retry.";
    }
    if (error.kind === "rate_limited") {
      return "Too many attempts. Try again later.";
    }
  }
  return "We could not save your profile. Try again.";
}

/**
 * "Complete your profile": the minimum the API needs before the real screens
 * work. `hasProfile` is true when only the traveler is missing (a previous
 * attempt got as far as the profile): the display name is then not asked again
 * and the profile is never written a second time.
 */
export function CompleteProfileForm({ hasProfile }: { hasProfile: boolean }) {
  const router = useRouter();
  const mutation = useCompleteProfileMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CompleteProfileFormValues>({
    resolver: zodResolver(completeProfileSchema),
    defaultValues: { firstName: "", lastName: "", displayName: "" },
  });

  async function onSubmit(values: CompleteProfileFormValues) {
    setFormError(null);
    try {
      await mutation.mutateAsync({
        firstName: values.firstName,
        lastName: values.lastName,
        displayName: resolveDisplayName(values),
        createProfile: !hasProfile,
      });
      router.replace(POST_LOGIN_PATH);
    } catch (error) {
      setFormError(failureMessage(error));
    }
  }

  return (
    <AuthCard
      title="Complete your profile"
      description="One last step before your trips: tell us who you are. This is how you will appear to the people you travel with."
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
            name="firstName"
            label="First name"
            autoComplete="given-name"
            autoFocus
          />
          <AuthField
            control={form.control}
            name="lastName"
            label="Last name"
            autoComplete="family-name"
          />
          {hasProfile ? null : (
            <AuthField
              control={form.control}
              name="displayName"
              label="Display name (optional)"
              autoComplete="nickname"
            />
          )}
          <Button
            type="submit"
            className="h-9 w-full"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting ? "Saving…" : "Continue"}
          </Button>
        </form>
      </Form>
    </AuthCard>
  );
}
