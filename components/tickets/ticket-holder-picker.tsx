"use client";

import { useState, type FormEvent } from "react";
import { Search, X } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useCadencersQuery,
  useSearchPersonByHandleMutation,
} from "@/lib/api/queries";
import { formatHandle } from "@/lib/handles";
import type { Person } from "@/lib/api/types";

const UNASSIGNED = "__unassigned__";
const SEARCH_OTHER = "__search__";

/**
 * Assigns a ticket holder from "my People" (my Cadencers, the easy/primary
 * path) with a fallback exact-handle search for anyone else — the same
 * privacy-safe search already used to find a non-Cadencer elsewhere in the
 * app (see components/cadencers/cadencer-search.tsx). This is deliberately
 * how a ticket can end up assigned to someone who isn't a friend yet, which
 * is what triggers the invite-to-trip flow.
 */
export function TicketHolderPicker({
  value,
  onChange,
  foundOther,
  onFoundOtherChange,
}: {
  value: string | null;
  onChange: (personId: string | null) => void;
  /** The person found via the handle-search fallback, if that's the current selection — kept by the caller so the picker can show their name instead of just an id. */
  foundOther: Person | null;
  onFoundOtherChange: (person: Person | null) => void;
}) {
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const cadencersQuery = useCadencersQuery();
  const searchMutation = useSearchPersonByHandleMutation();
  const cadencers = cadencersQuery.data ?? [];

  const isKnownCadencer =
    value != null && cadencers.some((p) => p.id === value);
  const selectValue =
    value === null ? UNASSIGNED : isKnownCadencer ? value : SEARCH_OTHER;

  // Base UI's Select.Value only resolves a selected item's rendered label
  // when the Root is given an explicit `items` map — otherwise it falls
  // back to showing the raw value (e.g. the "__unassigned__" sentinel
  // itself, not "Unassigned").
  const selectItems: Record<string, string> = {
    [UNASSIGNED]: "Unassigned",
    ...Object.fromEntries(cadencers.map((person) => [person.id, person.name])),
    [SEARCH_OTHER]:
      foundOther && !isKnownCadencer
        ? `${foundOther.name} (${formatHandle(foundOther.handle)})`
        : "Someone else, by handle…",
  };

  function onSelectChange(next: string | null) {
    if (next === UNASSIGNED || next === null) {
      onFoundOtherChange(null);
      onChange(null);
      setSearching(false);
    } else if (next === SEARCH_OTHER) {
      setSearching(true);
    } else {
      onFoundOtherChange(null);
      onChange(next);
      setSearching(false);
    }
  }

  function onSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim()) return;
    searchMutation.mutate(query, {
      onSuccess: (person) => {
        if (person) {
          onFoundOtherChange(person);
          onChange(person.id);
          setSearching(false);
        }
      },
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Select
        items={selectItems}
        value={selectValue}
        onValueChange={onSelectChange}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Unassigned" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
          {cadencers.map((person) => (
            <SelectItem key={person.id} value={person.id}>
              {person.name}
            </SelectItem>
          ))}
          <SelectItem value={SEARCH_OTHER}>
            {foundOther && !isKnownCadencer
              ? `${foundOther.name} (${formatHandle(foundOther.handle)})`
              : "Someone else, by handle…"}
          </SelectItem>
        </SelectContent>
      </Select>

      {searching && (
        <form onSubmit={onSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Exact handle, e.g. @yuki"
              className="h-8 pl-8 text-sm"
            />
          </div>
          <Button type="submit" size="sm" disabled={searchMutation.isPending}>
            {searchMutation.isPending ? "Searching…" : "Find"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Cancel search"
            onClick={() => setSearching(false)}
          >
            <X />
          </Button>
        </form>
      )}

      {searchMutation.isSuccess &&
        searchMutation.data === null &&
        !searching && (
          <p className="text-xs text-muted-foreground">
            No Cadencer found with that exact handle.
          </p>
        )}

      {foundOther && !isKnownCadencer && !searching && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Avatar size="sm">
            <AvatarFallback>
              {foundOther.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          Assigned to {foundOther.name} — not yet one of your Cadencers.
        </div>
      )}
    </div>
  );
}
