import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Trip } from "@/lib/api/types";

/**
 * Destination photo banner for a trip, or a coral-gradient fallback with the
 * destination's initial when `trip.imageUrl` is absent — never a broken
 * image, never a blank box. The caller must give this a positioned,
 * explicitly-sized wrapper (via `className`, e.g. `relative h-36 w-full`),
 * since it renders `next/image` with `fill`.
 */
export function TripImageBanner({
  trip,
  sizes,
  priority = false,
  className,
}: {
  trip: Trip;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-primary-200", className)}>
      {trip.imageUrl ? (
        <Image
          src={trip.imageUrl}
          alt={`${trip.destination} destination photo`}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary-400 via-primary-600 to-primary-800 text-4xl font-semibold text-white"
        >
          {trip.destination.trim().charAt(0).toUpperCase() || "?"}
        </div>
      )}
    </div>
  );
}
