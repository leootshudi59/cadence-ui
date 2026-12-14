"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { AppLink } from "@/components/shell/app-link";
import { NavLinks } from "@/components/shell/nav-links";
import { UserMenu } from "@/components/shell/user-menu";
import { MockControls } from "@/components/dev/mock-controls";
import { MobileNavSheet } from "@/components/shell/mobile-nav-sheet";

// Full-width coral bar replacing the old sidebar. bg-primary-700, not
// primary-500: white text on primary-500 measures ~3:1 (fails WCAG AA, see
// app/globals.css's --primary-foreground comment); primary-700 measures
// ~6.6:1 against white, verified via the same OKLCH/contrast method used in
// step 15, comfortably clearing AA for both the 14px links and the smaller
// MockControls labels.
export function TopNav() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-primary-700">
      <div className="flex h-14 items-center gap-4 px-4 sm:px-6">
        <AppLink
          href="/trips"
          className="font-heading shrink-0 text-lg font-semibold text-white"
        >
          Cadence
        </AppLink>

        <div className="hidden flex-1 lg:block">
          <NavLinks variant="bar" />
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <MockControls />
          <UserMenu />
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="-mr-1 flex size-8 items-center justify-center rounded-lg text-white/85 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-white/40 lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="size-5" />
          </button>
        </div>
      </div>

      <MobileNavSheet open={mobileOpen} onOpenChange={setMobileOpen} />
    </header>
  );
}
