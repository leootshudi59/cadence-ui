"use client";

import { CompleteProfileForm } from "@/components/onboarding/complete-profile-form";
import { useBootstrap } from "@/lib/api/http/profile";

// Protected like every app route (the proxy and AuthGate), and rendered inside
// ProfileGate, which only lets an incomplete account stay here.
export default function OnboardingPage() {
  const bootstrap = useBootstrap();
  if (bootstrap.status !== "incomplete") return null;
  return <CompleteProfileForm hasProfile={bootstrap.hasProfile} />;
}
