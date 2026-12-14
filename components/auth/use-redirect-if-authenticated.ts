"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { POST_LOGIN_PATH } from "@/lib/session/config";
import { useAuth, type AuthStatus } from "./use-auth";

/**
 * For /login, /signup and /signup/verify: a visitor who has (or has just
 * obtained) a session has nothing to do there and moves on. Returns the
 * status so the page can show its form only while "unauthenticated".
 */
export function useRedirectIfAuthenticated(): AuthStatus {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") router.replace(POST_LOGIN_PATH);
  }, [status, router]);

  return status;
}
