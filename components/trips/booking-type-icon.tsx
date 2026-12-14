import {
  Bus,
  Plane,
  TrainFront,
  BedDouble,
  UtensilsCrossed,
  Ticket,
} from "lucide-react";
import type { BookingType } from "@/lib/api/http/adapters/booking";

/**
 * Renders the icon for a booking type directly (rather than resolving to a
 * component reference and rendering that), so no capitalised local variable
 * is ever assigned a dynamically-looked-up component during render.
 */
export function BookingTypeIcon({
  type,
  className,
}: {
  type: BookingType;
  className?: string;
}) {
  switch (type) {
    case "flight":
      return <Plane className={className} />;
    case "train":
      return <TrainFront className={className} />;
    case "lodging":
      return <BedDouble className={className} />;
    case "restaurant":
      return <UtensilsCrossed className={className} />;
    case "activity":
      return <Ticket className={className} />;
    case "transport":
      return <Bus className={className} />;
  }
}
