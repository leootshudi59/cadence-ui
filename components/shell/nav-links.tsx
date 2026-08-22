"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Plane,
  CalendarDays,
  Users,
  FileText,
  Wallet,
  Inbox,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { CURRENT_PERSON_ID } from "@/lib/api/client";
import {
  useConnectionRequestsQuery,
  useReviewQueueQuery,
  useTripInvitationsQuery,
} from "@/lib/api/queries";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const navItems: NavItem[] = [
  { href: "/trips", label: "Trips", icon: Plane },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/cadencers", label: "Cadencers", icon: Users },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/expenses", label: "Expenses", icon: Wallet },
  { href: "/inbox", label: "Inbox", icon: Inbox },
];

/** Pending review-queue items + pending incoming Cadencer requests + pending incoming trip invitations — the three "needs your action" notification types. */
function useInboxUnreadCount(): number {
  const reviewQueueQuery = useReviewQueueQuery();
  const requestsQuery = useConnectionRequestsQuery();
  const tripInvitationsQuery = useTripInvitationsQuery();
  const pendingReview = reviewQueueQuery.data?.length ?? 0;
  const pendingIncoming =
    requestsQuery.data?.filter(
      (request) => request.toPerson.id === CURRENT_PERSON_ID,
    ).length ?? 0;
  const pendingIncomingTripInvitations =
    tripInvitationsQuery.data?.filter(
      (invitation) => invitation.toPerson.id === CURRENT_PERSON_ID,
    ).length ?? 0;
  return pendingReview + pendingIncoming + pendingIncomingTripInvitations;
}

/**
 * `bar`: horizontal, white-on-coral text for the top nav bar (desktop).
 * `sheet`: vertical, light-surface text for the mobile hamburger sheet —
 * the coral bar's white-on-white active state doesn't work on a light
 * popover surface, so this variant mirrors the old sidebar's styling instead.
 */
export function NavLinks({
  variant = "bar",
  onNavigate = () => {},
}: {
  variant?: "bar" | "sheet";
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const inboxUnreadCount = useInboxUnreadCount();

  return (
    <div
      className={cn(
        variant === "bar" ? "flex items-center gap-1" : "flex flex-col gap-1",
      )}
    >
      {navItems.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href;
        const unreadCount = href === "/inbox" ? inboxUnreadCount : 0;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={cn(
              variant === "bar"
                ? "flex items-center gap-2 border-b-2 border-transparent px-3 py-2 text-sm font-medium text-white/85 transition-colors hover:text-white"
                : "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              variant === "bar" &&
                isActive &&
                "border-white font-semibold text-white",
              variant === "sheet" &&
                isActive &&
                "bg-primary-100 text-primary-700",
            )}
          >
            <Icon className="size-4" />
            {label}
            {unreadCount > 0 && (
              <Badge
                variant="secondary"
                className={cn(
                  "h-4.5 min-w-4.5 px-1",
                  variant === "bar" && "bg-white text-primary-700",
                )}
              >
                {unreadCount}
              </Badge>
            )}
          </Link>
        );
      })}
    </div>
  );
}
