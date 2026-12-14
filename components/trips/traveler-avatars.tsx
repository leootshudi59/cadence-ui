import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
} from "@/components/ui/avatar";

/** Anything with an id and a display name: a participant, a Cadencer... */
interface Traveler {
  id: string;
  name: string;
}

function initials(name: string): string {
  return name.slice(0, 2).toUpperCase();
}

export function TravelerAvatars({
  travelers,
  max = 3,
}: {
  travelers: readonly Traveler[];
  max?: number;
}) {
  const shown = travelers.slice(0, max);
  const overflow = travelers.length - shown.length;

  return (
    <AvatarGroup>
      {shown.map((traveler) => (
        <Avatar key={traveler.id} size="sm" title={traveler.name}>
          <AvatarFallback>{initials(traveler.name)}</AvatarFallback>
        </Avatar>
      ))}
      {overflow > 0 && <AvatarGroupCount>+{overflow}</AvatarGroupCount>}
    </AvatarGroup>
  );
}
