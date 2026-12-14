"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ErrorState } from "@/components/states/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useBootstrap } from "@/lib/api/http/profile";
import { ONBOARDING_PATH, POST_LOGIN_PATH } from "@/lib/session/config";

function GateSkeleton() {
  return (
    <div
      className="flex flex-col gap-4 py-6"
      aria-busy="true"
      data-profile-gate="waiting"
    >
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

/**
 * Runs for a SIGNED-IN user on every protected route: an account that has a
 * profile and its own traveler passes straight through and never sees the
 * setup screen; one that lacks either is sent to /onboarding first, and once
 * complete is sent away from it. A failure to find out (API down, offline) is
 * shown as an error with a retry: only a definite "no profile" (404) ever
 * leads to the setup screen.
 *
 * It is only mounted while signed in (AuthGate), so its queries cannot outlive
 * the session or be re-created after the cache is cleared at sign-out.
 */
export function ProfileGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const bootstrap = useBootstrap();
  const onOnboarding = pathname === ONBOARDING_PATH;

  useEffect(() => {
    if (bootstrap.status === "incomplete" && !onOnboarding) {
      router.replace(ONBOARDING_PATH);
    } else if (bootstrap.status === "complete" && onOnboarding) {
      router.replace(POST_LOGIN_PATH);
    }
  }, [bootstrap.status, onOnboarding, router]);

  if (bootstrap.status === "loading") return <GateSkeleton />;

  if (bootstrap.status === "error") {
    return (
      <div className="py-6">
        <ErrorState
          message="We could not check your profile. Try again in a moment."
          onRetry={bootstrap.retry}
        />
      </div>
    );
  }

  // Redirecting: show nothing of the page that is about to be left.
  if (bootstrap.status === "incomplete" && !onOnboarding)
    return <GateSkeleton />;
  if (bootstrap.status === "complete" && onOnboarding) return <GateSkeleton />;

  return children;
}
