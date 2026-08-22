"use client";

import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * The single wiring point for destination search. Swapping the placeholder
 * behavior for a real search (comparator, third-party widget — later
 * session) is a change to this one function, nowhere else.
 */
function searchDestinations(query: string): void {
  console.log("[destination search]", query);
}

export function TripSearchBar({ className }: { className?: string }) {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    searchDestinations(query);
    setSubmitted(true);
  }

  return (
    <form
      onSubmit={onSubmit}
      className={cn("flex flex-col gap-1.5", className)}
    >
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSubmitted(false);
          }}
          placeholder="Where do you want to go?"
          className="h-11 rounded-xl pr-3 pl-10 text-base sm:h-12"
        />
      </div>
      {submitted && (
        <p className="pl-1 text-xs text-muted-foreground">
          Destination search is coming soon — for now, use &quot;New trip&quot;
          to add it directly.
        </p>
      )}
    </form>
  );
}
