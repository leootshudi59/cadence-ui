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
import type { Person, Trip } from "@/lib/api/types";
import { ViolationSummary } from "@/components/violations/violation-summary";
import { TravelerAvatars } from "./traveler-avatars";
import { TripImageBanner } from "./trip-image-banner";

function tripDate(dateOnly: string, ianaZone: string) {
  return formatDate(fromLocal({ local: `${dateOnly}T00:00:00`, ianaZone }));
}

export function TripCard({
  trip,
  travelers,
}: {
  trip: Trip;
  travelers: Person[];
}) {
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
          trip={trip}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="-mt-(--card-spacing) mb-1 h-36 w-full rounded-t-xl"
        />
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle>{trip.name}</CardTitle>
              <CardDescription className="mt-0.5 flex items-center gap-1">
                <MapPin className="size-3.5" />
                {trip.destination}
              </CardDescription>
            </div>
            {isPast && <Badge variant="outline">Past</Badge>}
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {tripDate(trip.startDate, trip.ianaZone)} –{" "}
            {tripDate(trip.endDate, trip.ianaZone)}
          </p>
          <div className="flex items-center justify-between gap-2">
            <TravelerAvatars travelers={travelers} />
            <ViolationSummary violations={trip.violations} />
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
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      </CardContent>
    </Card>
  );
}
