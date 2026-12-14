"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ApiError } from "@/lib/api/http/errors";

function failureMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === "not_found") {
      return "This trip no longer exists, or you are not allowed to delete it.";
    }
    if (error.kind === "network") {
      return "Could not reach the server. Check your connection and retry.";
    }
  }
  return "We could not delete the trip. Try again.";
}

/**
 * Confirmation before deleting a trip. Rendered only for the trip's owner (the
 * database lets nobody else delete it); the page owns the mutation, so it can
 * show a neutral "deleted" state while it navigates away.
 */
export function DeleteTripDialog({
  title,
  onDelete,
}: {
  title: string;
  onDelete: () => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setPending(true);
    setError(null);
    try {
      await onDelete();
      // The page takes over (navigates away); nothing more to do here.
    } catch (cause) {
      setError(failureMessage(cause));
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <DialogTrigger
        render={
          <Button variant="outline">
            <Trash2 />
            Delete trip
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete this trip?</DialogTitle>
          <DialogDescription>
            &ldquo;{title}&rdquo; and everything attached to it will be deleted
            for good. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose
            render={
              <Button variant="outline" disabled={pending}>
                Cancel
              </Button>
            }
          />
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => void confirm()}
          >
            {pending ? "Deleting…" : "Delete trip"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
