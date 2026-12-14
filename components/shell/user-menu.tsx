"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/auth/use-auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LOGIN_PATH } from "@/lib/session/config";
import { logout } from "@/lib/session/client";

export function UserMenu() {
  const { status, user } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  if (status === "loading") {
    return (
      <div
        className="size-8 animate-pulse rounded-full bg-white/20"
        aria-hidden="true"
      />
    );
  }

  if (status === "unauthenticated" || user === null) {
    return (
      <Link
        href={LOGIN_PATH}
        className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-white/85 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-white/40"
      >
        Sign in
      </Link>
    );
  }

  async function signOut() {
    setSigningOut(true);
    // AuthProvider clears the query cache and redirects to /login as soon as
    // the session ends.
    await logout();
    setSigningOut(false);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Avatar>
          <AvatarFallback>
            {user.email.charAt(0).toUpperCase() || "C"}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="max-w-56 truncate">
            {user.email}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled>Profile</DropdownMenuItem>
          <DropdownMenuItem disabled>Settings</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={signingOut}
            onClick={() => void signOut()}
          >
            {signingOut ? "Signing out…" : "Sign out"}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
