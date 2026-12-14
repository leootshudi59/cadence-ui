import { AuthGate } from "@/components/auth/auth-gate";
import { TopNav } from "@/components/shell/top-nav";

/**
 * The one place page width/margins are decided. `max-w-7xl` caps content on
 * a wide monitor; padding grows with the breakpoint instead of staying a
 * flat value, so mobile isn't left with padding sized for desktop. TopNav
 * sits outside this container (a sibling, not a child) so it stays full-
 * viewport-width by construction — no override needed. A page that must
 * also be full-bleed (the trip detail hero) breaks back out of this
 * container itself via a left-1/2/w-screen/-translate-x-1/2 trick; the
 * `overflow-x-hidden` here clips the sub-pixel bleed that trick can cause
 * on a desktop viewport with a non-overlay scrollbar, so it can never turn
 * into a page-level horizontal scrollbar.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <TopNav />
      <main className="flex-1">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <AuthGate>{children}</AuthGate>
        </div>
      </main>
    </div>
  );
}
