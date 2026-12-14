"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ProfileGate } from "@/components/onboarding/profile-gate";
import { Skeleton } from "@/components/ui/skeleton";
import { LOGIN_PATH } from "@/lib/session/config";
import { isPublicPath } from "@/lib/session/routes";
import { useAuth } from "./use-auth";

/**
 * The client half of route protection. proxy.ts redirects a visitor with no
 * session cookie before the page is even served; this covers the rest: until
 * the session has been restored (the browser starts with an empty memory) a
 * protected route shows a skeleton instead of its content, and if there turns
 * out to be no valid session the visitor is sent to /login. Public routes
 * (/login, /signup, /signup/verify, /health) render straight away. Once
 * signed in, a protected route also goes through ProfileGate (an account with
 * no profile yet is sent to /onboarding first).
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status } = useAuth();
  const isPublic = isPublicPath(pathname);

  useEffect(() => {
    if (!isPublic && status === "unauthenticated") router.replace(LOGIN_PATH);
  }, [isPublic, status, router]);

  if (!isPublic && status !== "authenticated") {
    return (
      <div
        className="flex flex-col gap-4 py-6"
        aria-busy="true"
        data-auth-gate="waiting"
      >
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return isPublic ? children : <ProfileGate>{children}</ProfileGate>;
}
