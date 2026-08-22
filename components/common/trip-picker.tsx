"use client";

import { ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Trip } from "@/lib/api/types";

/** A read-only trip filter — picks which trip's data to view, never mutates anything. */
export function TripPicker({
  trips,
  selectedTripId,
  onSelect,
}: {
  trips: Trip[];
  selectedTripId: string | undefined;
  onSelect: (tripId: string) => void;
}) {
  const selected = trips.find((trip) => trip.id === selectedTripId);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="outline" size="sm">
            {selected ? selected.name : "Select a trip"}
            <ChevronsUpDown />
          </Button>
        }
      />
      <DropdownMenuContent align="start">
        {trips.map((trip) => (
          <DropdownMenuItem key={trip.id} onClick={() => onSelect(trip.id)}>
            {trip.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
