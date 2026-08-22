"use client";

import { useState } from "react";
import { Ticket as TicketIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { FileDropZone } from "@/components/common/file-drop-zone";
import { TicketHolderPicker } from "@/components/tickets/ticket-holder-picker";
import { useUploadTicketMutation } from "@/lib/api/queries";
import type { Person } from "@/lib/api/types";

export function TicketUploadDialog({ bookingId }: { bookingId: string }) {
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [holderId, setHolderId] = useState<string | null>(null);
  const [foundOther, setFoundOther] = useState<Person | null>(null);
  const uploadMutation = useUploadTicketMutation();

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      uploadMutation.reset();
      setFileName(null);
      setHolderId(null);
      setFoundOther(null);
    }
  }

  function onSubmit() {
    if (!fileName) return;
    uploadMutation.mutate(
      { bookingId, fileName, holderId },
      { onSuccess: () => onOpenChange(false) },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={
          <Button type="button" variant="outline" size="sm">
            <TicketIcon />
            Upload a ticket
          </Button>
        }
      />
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Upload a ticket</DialogTitle>
          <DialogDescription>
            No real file handling this phase — only the filename is kept. Works
            the same for a flight boarding pass, a museum entry, or any other
            booking.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <FileDropZone
            accept="application/pdf,image/*"
            fileName={fileName}
            onFile={(file) => setFileName(file?.name ?? null)}
            label="Drop a ticket, or click to choose one"
          />

          <div className="flex flex-col gap-1.5">
            <Label>Holder</Label>
            <TicketHolderPicker
              value={holderId}
              onChange={setHolderId}
              foundOther={foundOther}
              onFoundOtherChange={setFoundOther}
            />
            <p className="text-xs text-muted-foreground">
              Can be left unassigned and assigned afterwards.
            </p>
          </div>

          {uploadMutation.isError && (
            <p className="text-sm text-destructive">
              {uploadMutation.error.message}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            disabled={!fileName || uploadMutation.isPending}
            onClick={onSubmit}
          >
            {uploadMutation.isPending ? "Uploading…" : "Upload"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
