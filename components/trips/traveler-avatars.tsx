import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
} from "@/components/ui/avatar";
import type { Person } from "@/lib/api/types";

function initials(name: string): string {
  return name.slice(0, 2).toUpperCase();
}

export function TravelerAvatars({
  travelers,
  max = 3,
}: {
  travelers: Person[];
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
