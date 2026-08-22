import Image from "next/image";
import { MapPin } from "lucide-react";
import { formatDate, fromLocal } from "@/lib/time";
import type { Person, Trip } from "@/lib/api/types";
import { TravelerAvatars } from "./traveler-avatars";
import { ViolationSummary } from "@/components/violations/violation-summary";

function tripDate(dateOnly: string, ianaZone: string) {
  return formatDate(fromLocal({ local: `${dateOnly}T00:00:00`, ianaZone }));
}

/**
 * Full-bleed trip detail header — edge to edge under the top nav bar, no
 * page padding. Deliberately doesn't reuse TripImageBanner: that component's
 * fallback centers a big initial letter, which was designed for a banner
 * with no other text on it (the trip-card use case). Here real heading text
 * always sits over the image/gradient, so the no-photo fallback instead
 * reuses the same bottom-heavy-dark gradient trick with the coral ramp
 * itself, rather than layering a letter under the heading too.
 *
 * `left-1/2 w-screen -translate-x-1/2` breaks this out of AppShell's
 * centered, padded, max-w-7xl container (step 24) — required now that the
 * page's content sits inside that container by default. AppShell's own
 * `overflow-x-hidden` absorbs the sub-pixel bleed `100vw` can cause where a
 * desktop scrollbar is reserved-width rather than overlay.
 */
export function TripHero({
  trip,
  travelers,
}: {
  trip: Trip;
  travelers: Person[];
}) {
  return (
    <div className="relative left-1/2 h-[280px] w-screen -translate-x-1/2 overflow-hidden sm:h-[320px] lg:h-[360px]">
      {trip.imageUrl ? (
        <>
          <Image
            src={trip.imageUrl}
            alt={`${trip.destination} destination photo`}
            fill
            sizes="100vw"
            priority
            className="object-cover"
          />
          {/*
            MANDATORY scrim: a destination photo is mostly sky, and the
            heading sits at the bottom, so the gradient is anchored there —
            black/75 directly behind the text, fading to transparent by the
            top third where there's no text to protect. Verified against the
            lightest plausible area of a sky-heavy photo, not an average.
          */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
        </>
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-primary-900 via-primary-700 to-primary-500"
        />
      )}

      <div className="relative z-10 flex h-full flex-col justify-end gap-3 p-6 text-white sm:p-8">
        <div className="flex flex-col gap-1">
          <p className="flex items-center gap-1 text-xs font-medium tracking-wide text-white/80 uppercase">
            <MapPin className="size-3.5" />
            {trip.name}
          </p>
          <h1 className="text-3xl font-semibold text-balance drop-shadow-sm sm:text-4xl">
            Trip to {trip.destination}
          </h1>
          <p className="text-sm text-white/90 sm:text-base">
            {tripDate(trip.startDate, trip.ianaZone)} –{" "}
            {tripDate(trip.endDate, trip.ianaZone)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <TravelerAvatars travelers={travelers} />
          {/*
            Solid white chip regardless of severity color — a translucent
            badge (the default bg-destructive/10 etc.) would pick up the
            photo behind it and lose contrast; this must stay legible no
            matter what's under it, since it's the point of the product.
          */}
          <ViolationSummary
            violations={trip.violations}
            badgeClassName="bg-white/95 shadow-sm"
          />
        </div>
      </div>
    </div>
  );
}
