import Link from "next/link";
import { MapPin } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { dateKey, formatDate, fromLocal, now } from "@/lib/time";
import {
  TRIP_STATUS_LABEL,
  type ParticipantView,
  type TripView,
} from "@/lib/api/http/adapters/trip";
import {
  worstSeverity,
  type ViolationView,
} from "@/lib/api/http/adapters/booking";
import { SeverityBadge } from "@/components/violations/severity-badge";
import { TravelerAvatars } from "./traveler-avatars";
import { TripImageBanner } from "./trip-image-banner";

function tripDate(dateOnly: string, ianaZone: string) {
  return formatDate(fromLocal({ local: `${dateOnly}T00:00:00`, ianaZone }));
}

/**
 * One trip of the real list. `participants` is undefined while they load (a
 * small placeholder keeps the card's height). The badge is the trip's WORST
 * alert and how many of that severity there are; nothing is shown for a trip
 * with none, and nothing while they are still loading, so a missing badge
 * never stands for "not checked yet".
 */
export function TripCard({
  trip,
  participants,
  participantsUnavailable = false,
  violations,
  violationsUnavailable = false,
}: {
  trip: TripView;
  participants: readonly ParticipantView[] | undefined;
  /** The participants request failed: say so instead of showing nobody. */
  participantsUnavailable?: boolean;
  /** undefined while they load. */
  violations?: readonly ViolationView[] | undefined;
  /** The alerts request failed: say so instead of showing nothing. */
  violationsUnavailable?: boolean;
}) {
  const worst = violations ? worstSeverity(violations) : undefined;
  const worstCount = worst
    ? violations?.filter((v) => v.severity === worst).length
    : undefined;
  // A trip is past once its destination-local end date has elapsed — judged
  // in the place's own zone, never the viewer's.
  const isPast = trip.endDate < dateKey(now(trip.ianaZone));

  return (
    <Link href={`/trips/${trip.id}`}>
      <Card
        className={cn(
          "h-full transition-shadow hover:shadow-md",
          isPast && "opacity-70",
        )}
      >
        <TripImageBanner
          destination={trip.destinationLabel}
          imageUrl={trip.imageUrl}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="-mt-(--card-spacing) mb-1 h-36 w-full rounded-t-xl"
        />
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle>{trip.title}</CardTitle>
              <CardDescription className="mt-0.5 flex items-center gap-1">
                <MapPin className="size-3.5" />
                {trip.destinationLabel}
              </CardDescription>
            </div>
            <Badge
              variant={trip.status === "cancelled" ? "destructive" : "outline"}
            >
              {TRIP_STATUS_LABEL[trip.status]}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {tripDate(trip.startDate, trip.ianaZone)} –{" "}
            {tripDate(trip.endDate, trip.ianaZone)}
          </p>
          <div className="flex items-center justify-between gap-2">
            {participantsUnavailable ? (
              <span className="text-xs text-muted-foreground">
                Participants unavailable
              </span>
            ) : participants === undefined ? (
              <Skeleton className="size-6 rounded-full" />
            ) : (
              <TravelerAvatars travelers={participants} />
            )}
            {violationsUnavailable ? (
              <span className="text-xs text-muted-foreground">
                Alerts unavailable
              </span>
            ) : worst ? (
              <span data-trip-worst-severity={worst}>
                <SeverityBadge severity={worst} count={worstCount} />
              </span>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export function TripCardSkeleton() {
  return (
    <Card>
      <Skeleton className="-mt-(--card-spacing) mb-1 h-36 w-full rounded-t-xl rounded-b-none" />
      <CardHeader>
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="mt-2 h-4 w-1/2" />
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Skeleton className="h-4 w-1/3" />
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      </CardContent>
    </Card>
  );
}
