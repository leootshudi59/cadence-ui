"use client";

import { useState, type FormEvent } from "react";
import { Search, UserPlus, X } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CURRENT_PERSON_ID } from "@/lib/api/client";
import {
  useCadencersQuery,
  useCancelConnectionRequestMutation,
  useConnectionRequestsQuery,
  useSearchPersonByHandleMutation,
  useSendConnectionRequestMutation,
} from "@/lib/api/queries";
import { findOutgoingRequest, personConnectionStatus } from "@/lib/connections";
import { formatHandle } from "@/lib/handles";
import type { ConnectionRequest, Person } from "@/lib/api/types";

/**
 * PRIVACY: this is a single exact-handle lookup, never a browsable list —
 * see the comment on Person.handle in lib/api/types.ts. There is
 * deliberately no "search as you type" suggestion list here either, for the
 * same reason.
 */
export function CadencerSearch() {
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(false);
  const [result, setResult] = useState<Person | null>(null);

  const searchMutation = useSearchPersonByHandleMutation();
  const sendMutation = useSendConnectionRequestMutation();
  const cancelMutation = useCancelConnectionRequestMutation();
  const cadencersQuery = useCadencersQuery();
  const requestsQuery = useConnectionRequestsQuery();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim()) return;
    searchMutation.mutate(query, {
      onSuccess: (person) => {
        setResult(person);
        setSearched(true);
      },
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={onSubmit} className="flex max-w-sm gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearched(false);
            }}
            placeholder="Search by exact handle, e.g. @yuki"
            className="pl-9"
          />
        </div>
        <Button
          type="submit"
          variant="outline"
          disabled={searchMutation.isPending}
        >
          {searchMutation.isPending ? "Searching…" : "Search"}
        </Button>
      </form>

      {searched && (
        <SearchResult
          result={result}
          cadencerIds={cadencersQuery.data?.map((person) => person.id) ?? []}
          requests={requestsQuery.data ?? []}
          onAdd={(personId) => sendMutation.mutate(personId)}
          onCancel={(requestId) => cancelMutation.mutate(requestId)}
          sendPending={sendMutation.isPending}
          cancelPending={cancelMutation.isPending}
        />
      )}
    </div>
  );
}

function SearchResult({
  result,
  cadencerIds,
  requests,
  onAdd,
  onCancel,
  sendPending,
  cancelPending,
}: {
  result: Person | null;
  cadencerIds: string[];
  requests: ConnectionRequest[];
  onAdd: (personId: string) => void;
  onCancel: (requestId: string) => void;
  sendPending: boolean;
  cancelPending: boolean;
}) {
  if (!result) {
    return (
      <p className="text-sm text-muted-foreground">
        No Cadencer found with that handle. Double-check the spelling — handle
        search never suggests close matches, on purpose.
      </p>
    );
  }

  const status = personConnectionStatus(
    result.id,
    CURRENT_PERSON_ID,
    cadencerIds,
    requests,
  );
  const outgoing = findOutgoingRequest(result.id, CURRENT_PERSON_ID, requests);

  return (
    <div className="flex max-w-sm flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        <Avatar size="sm">
          <AvatarFallback>
            {result.name.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{result.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatHandle(result.handle)}
          </p>
        </div>
      </div>

      {status === "self" && (
        <Badge variant="outline" className="sm:ml-auto">
          That&apos;s you
        </Badge>
      )}
      {status === "cadencer" && (
        <Badge variant="outline" className="sm:ml-auto">
          Already a Cadencer
        </Badge>
      )}
      {status === "pending-incoming" && (
        <Badge
          variant="outline"
          className="h-auto whitespace-normal py-1 text-left sm:ml-auto"
        >
          Sent you a request — check the inbox
        </Badge>
      )}
      {status === "pending-outgoing" && outgoing && (
        <div className="flex items-center gap-2 sm:ml-auto">
          <Badge variant="secondary">Pending</Badge>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Cancel request"
            disabled={cancelPending}
            onClick={() => onCancel(outgoing.id)}
          >
            <X />
          </Button>
        </div>
      )}
      {status === "none" && (
        <Button
          type="button"
          size="sm"
          className="h-11 sm:ml-auto sm:h-7"
          disabled={sendPending}
          onClick={() => onAdd(result.id)}
        >
          <UserPlus />
          Add Cadencer
        </Button>
      )}
    </div>
  );
}
