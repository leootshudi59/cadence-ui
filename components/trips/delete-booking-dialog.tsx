"use client";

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
} from "@/components/ui/dialog";
import { ApiError } from "@/lib/api/http/errors";

function failureMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === "not_found") {
      return "This booking no longer exists, or you are not allowed to delete it.";
    }
    if (error.kind === "network") {
      return "Could not reach the server. Check your connection and retry.";
    }
  }
  return "We could not delete the booking. Try again.";
}

/** Confirmation before deleting a booking (controlled: the page owns `open` and the mutation). */
export function DeleteBookingDialog({
  title,
  open,
  onOpenChange,
  onDelete,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => Promise<unknown>;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setPending(true);
    setError(null);
    try {
      await onDelete();
      onOpenChange(false);
    } catch (cause) {
      setError(failureMessage(cause));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        if (!next) setError(null);
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md" data-booking-dialog="delete">
        <DialogHeader>
          <DialogTitle>Delete this booking?</DialogTitle>
          <DialogDescription>
            &ldquo;{title}&rdquo; will be removed from the trip. The trip&apos;s
            alerts are recomputed without it. This cannot be undone.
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
            {pending ? "Deleting…" : "Delete booking"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
