import {
  AlarmClock,
  Baby,
  Coffee,
  Footprints,
  TriangleAlert,
  Accessibility,
} from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatHandle } from "@/lib/handles";
import { CadencerProfileDialog } from "@/components/cadencers/cadencer-profile-dialog";
import type { Person, TravelerProfile } from "@/lib/api/types";

/** One Cadencer's own constraints — never mixed with the group aggregate, which is a separate computed view. */
export function CadencerProfileCard({
  person,
  profile,
}: {
  person: Person;
  /** Undefined when this Cadencer has no profile on file yet — shown as a visible gap, not omitted. */
  profile: TravelerProfile | undefined;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {person.name}
          {profile?.childAge !== undefined && (
            <Badge variant="outline" className="gap-1">
              <Baby />
              {profile.childAge} yo
            </Badge>
          )}
        </CardTitle>
        <CardDescription>{formatHandle(person.handle)}</CardDescription>
        <CardAction>
          <CadencerProfileDialog person={person} profile={profile} />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 text-sm">
        {!profile ? (
          <p className="text-muted-foreground italic">
            No constraint profile on file yet.
          </p>
        ) : (
          <>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Footprints className="size-3.5" />
              {profile.maxWalkKmPerDay !== undefined
                ? `Max ${profile.maxWalkKmPerDay} km/day`
                : "No walking limit set"}
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <AlarmClock className="size-3.5" />
              {profile.earliestWakeTime
                ? `No wake before ${profile.earliestWakeTime}`
                : "No wake-time preference set"}
            </div>
            {profile.afternoonBreakMinutes !== undefined && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Coffee className="size-3.5" />
                {profile.afternoonBreakMinutes} min afternoon break
              </div>
            )}
            {profile.wheelchair && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Accessibility className="size-3.5" />
                Wheelchair user
              </div>
            )}
            {(profile.dietary.length > 0 || profile.allergies.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {profile.dietary.map((diet) => (
                  <Badge key={diet} variant="secondary">
                    {diet}
                  </Badge>
                ))}
                {profile.allergies.map((allergy) => (
                  <Badge key={allergy} variant="destructive" className="gap-1">
                    <TriangleAlert />
                    {allergy}
                  </Badge>
                ))}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
