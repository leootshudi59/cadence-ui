import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Destination photo banner for a trip, or a coral-gradient fallback with the
 * destination's initial when `imageUrl` is absent — never a broken
 * image, never a blank box. The caller must give this a positioned,
 * explicitly-sized wrapper (via `className`, e.g. `relative h-36 w-full`),
 * since it renders `next/image` with `fill`.
 */
export function TripImageBanner({
  destination,
  imageUrl,
  sizes,
  priority = false,
  className,
}: {
  /** "Tokyo, Japan": used for the alt text and the fallback's initial. */
  destination: string;
  imageUrl: string | null;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-primary-200", className)}>
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={`${destination} destination photo`}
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
          {destination.trim().charAt(0).toUpperCase() || "?"}
        </div>
      )}
    </div>
  );
}
