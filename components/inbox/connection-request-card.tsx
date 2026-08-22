"use client";

import { Check, X } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  useAcceptConnectionRequestMutation,
  useDeclineConnectionRequestMutation,
} from "@/lib/api/queries";
import { formatHandle } from "@/lib/handles";
import type { ConnectionRequest } from "@/lib/api/types";

/** One incoming Cadencer request — its own accept/decline action, never mixed with the review queue's "create booking" action. */
export function ConnectionRequestCard({
  request,
}: {
  request: ConnectionRequest;
}) {
  const acceptMutation = useAcceptConnectionRequestMutation();
  const declineMutation = useDeclineConnectionRequestMutation();
  const pending = acceptMutation.isPending || declineMutation.isPending;

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3 sm:flex-1">
          <Avatar size="sm">
            <AvatarFallback>
              {request.fromPerson.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{request.fromPerson.name}</p>
            <p className="text-xs text-muted-foreground">
              {formatHandle(request.fromPerson.handle)} wants to add you as a
              Cadencer
            </p>
            {(acceptMutation.isError || declineMutation.isError) && (
              <p className="mt-1 text-xs text-destructive">
                {(acceptMutation.error ?? declineMutation.error)?.message}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 flex-1 sm:h-7 sm:flex-none"
            disabled={pending}
            onClick={() => declineMutation.mutate(request.id)}
          >
            <X />
            Decline
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-11 flex-1 sm:h-7 sm:flex-none"
            disabled={pending}
            onClick={() => acceptMutation.mutate(request.id)}
          >
            <Check />
            Accept
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
