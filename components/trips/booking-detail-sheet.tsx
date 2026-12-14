"use client";

import { Pencil, Ticket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { BookingTypeIcon } from "@/components/trips/booking-type-icon";
import { FlightDetailView } from "@/components/trips/flight-detail-view";
import {
  bookingTypeLabel,
  type BookingView,
} from "@/lib/api/http/adapters/booking";
import { UNKNOWN_TRAVELER_NAME } from "@/lib/api/http/adapters/trip";
import { useBookingTravelersQuery } from "@/lib/api/http/bookings";
import { formatZoneLabel } from "@/lib/bookings";
import { formatDateTime, fromLocal } from "@/lib/time";

/**
 * Opened by clicking a booking row in the trip timeline. A sheet, not a
 * separate page: the trip detail page it sits over carries the mini
 * calendar, the map, and the rest of the day-by-day context, and navigating
 * away to a booking's own page would lose all of that. See CADENCE.md's
 * step-22 log for the drawer-vs-page call.
 *
 * It shows a REAL booking. A flight's legs come with the booking; everyone
 * else's travelers are read here (the booking response does not carry them).
 * Tickets are not on the real API yet, so that section says so, and the mock
 * tickets are never shown on a real booking.
 */
export function BookingDetailSheet({
  tripId,
  booking,
  travelerNames,
  canEdit,
  open,
  onOpenChange,
  onEdit,
  onDelete,
}: {
  tripId: string;
  booking: BookingView | null;
  /** Traveler id -> name, for the ones the account can read. */
  travelerNames: ReadonlyMap<string, string>;
  /** Only someone who can change the trip's plan is offered Edit and Delete. */
  canEdit: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (booking: BookingView) => void;
  onDelete: (booking: BookingView) => void;
}) {
  const start = booking
    ? fromLocal({ local: booking.startLocal, ianaZone: booking.ianaZone })
    : null;
  const end =
    booking?.endLocal != null
      ? fromLocal({
          local: booking.endLocal,
          ianaZone: booking.endIanaZone ?? booking.ianaZone,
        })
      : null;

  const travelersQuery = useBookingTravelersQuery(
    tripId,
    booking?.id ?? "",
    open && booking !== null && booking.type !== "flight",
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className={booking?.type === "flight" ? "sm:max-w-xl" : undefined}
      >
        {booking && (
          <>
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <BookingTypeIcon
                  type={booking.type}
                  className="size-4 shrink-0 text-muted-foreground"
                />
                {booking.title}
              </SheetTitle>
              <SheetDescription>
                {bookingTypeLabel(booking.type)}
                {start &&
                  ` · ${formatDateTime(start)} (${formatZoneLabel(booking.ianaZone)})`}
                {end &&
                  ` – ${formatDateTime(end)} (${formatZoneLabel(booking.endIanaZone ?? booking.ianaZone)})`}
                {booking.confirmationNumber && (
                  <>
                    {" "}
                    ·{" "}
                    <span className="font-mono">
                      {booking.confirmationNumber}
                    </span>
                  </>
                )}
              </SheetDescription>
            </SheetHeader>

            <SheetBody className="flex flex-col gap-6">
              {canEdit && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(booking)}
                  >
                    <Pencil />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onDelete(booking)}
                  >
                    <Trash2 />
                    Delete
                  </Button>
                </div>
              )}

              {booking.flight ? (
                <FlightDetailView
                  details={booking.flight}
                  travelerNames={travelerNames}
                />
              ) : (
                <div className="flex flex-col gap-2" data-booking-travelers>
                  <h3 className="text-sm font-semibold text-muted-foreground">
                    Travelers
                  </h3>
                  {travelersQuery.isPending && (
                    <Skeleton className="h-8 w-full rounded-lg" />
                  )}
                  {travelersQuery.isError && (
                    <p className="text-sm text-muted-foreground">
                      The travelers could not be loaded.
                    </p>
                  )}
                  {travelersQuery.data &&
                    (travelersQuery.data.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">
                        Nobody is assigned to this booking.
                      </p>
                    ) : (
                      <ul className="flex flex-col divide-y divide-border rounded-lg ring-1 ring-border">
                        {travelersQuery.data.map((assignment) => (
                          <li key={assignment.id} className="px-3 py-2 text-sm">
                            {travelerNames.get(assignment.travelerId) ??
                              UNKNOWN_TRAVELER_NAME}
                          </li>
                        ))}
                      </ul>
                    ))}
                </div>
              )}

              <div className="flex flex-col gap-2" data-booking-tickets>
                <h3 className="text-sm font-semibold text-muted-foreground">
                  Tickets
                </h3>
                <p className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm text-muted-foreground italic ring-1 ring-border">
                  <Ticket className="size-4 shrink-0" />
                  Tickets are coming soon.
                </p>
              </div>
            </SheetBody>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
