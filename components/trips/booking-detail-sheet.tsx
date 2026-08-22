"use client";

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
import { TicketList } from "@/components/tickets/ticket-list";
import { formatDateTime, fromLocal } from "@/lib/time";
import { bookingTypeLabel, formatZoneLabel } from "@/lib/bookings";
import type { Booking, Trip } from "@/lib/api/types";

/**
 * Opened by clicking a booking row in the trip timeline. A sheet, not a
 * separate page: the trip detail page it sits over carries the mini
 * calendar, the map, and the rest of the day-by-day context, and navigating
 * away to a booking's own page would lose all of that. See CADENCE.md's
 * step-22 log for the drawer-vs-page call.
 */
export function BookingDetailSheet({
  booking,
  trip,
  open,
  onOpenChange,
}: {
  booking: Booking | null;
  trip: Trip;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const start = booking
    ? fromLocal({ local: booking.startLocal, ianaZone: booking.ianaZone })
    : null;
  const end = booking?.endLocal
    ? fromLocal({
        local: booking.endLocal,
        ianaZone: booking.endIanaZone ?? booking.ianaZone,
      })
    : null;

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
                {end && ` – ${formatDateTime(end)}`}
                {booking.confirmationNumber && (
                  <>
                    {" "}
                    ·{" "}
                    <span className="font-mono">
                      {booking.confirmationNumber}
                    </span>
                  </>
                )}
                {booking.price !== undefined
                  ? ` · ${booking.price} ${booking.currency}`
                  : " · No price recorded"}
              </SheetDescription>
            </SheetHeader>

            <SheetBody className="flex flex-col gap-6">
              {booking.type === "flight" &&
                booking.details?.type === "flight" && (
                  <FlightDetailView details={booking.details} />
                )}
              <TicketList bookingId={booking.id} trip={trip} />
            </SheetBody>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
