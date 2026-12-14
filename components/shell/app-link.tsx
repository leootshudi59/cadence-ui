"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/use-auth";

/**
 * A link to a route that needs a session (the shell's navigation).
 *
 * Signed in: a normal client-side <Link>. Not signed in: a plain <a>, i.e. a
 * full page load, on purpose. The proxy answers a signed-out request for a
 * protected page with a redirect to /login, and Next's client router CACHES
 * that redirect (whether it came from a prefetch or from a click). After
 * signing in, router.replace("/trips") would then replay the cached redirect
 * and drop the user back on /login without ever asking the server again. A
 * full page load never enters that cache: the proxy just redirects, and once
 * a session exists the very same URL loads normally.
 */
export function AppLink({
  href,
  className,
  onClick,
  children,
}: {
  href: string;
  className?: string | undefined;
  onClick?: (() => void) | undefined;
  children: React.ReactNode;
}) {
  const { status } = useAuth();
  // Only pass the handler when there is one (exactOptionalPropertyTypes).
  const handler = onClick ? { onClick } : {};

  if (status === "authenticated") {
    return (
      <Link href={href} className={className} {...handler}>
        {children}
      </Link>
    );
  }

  return (
    // A plain anchor on purpose: see the comment above.
    <a href={href} className={className} {...handler}>
      {children}
    </a>
  );
}
