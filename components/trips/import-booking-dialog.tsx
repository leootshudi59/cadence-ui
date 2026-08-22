"use client";

import { useState } from "react";
import {
  CheckCircle2,
  FileUp,
  Inbox,
  Loader2,
  Mail,
  ScanLine,
  TriangleAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { FileDropZone } from "@/components/common/file-drop-zone";
import { useImportBookingMutation } from "@/lib/api/queries";
import { bookingTypeLabel } from "@/lib/bookings";
import type { BookingImportResult, RawIngestionSource } from "@/lib/api/types";

function ResultPanel({ result }: { result: BookingImportResult }) {
  const { outcome, extraction, resolvedStartZone } = result;
  const percent = Math.round(extraction.confidence * 100);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Confidence</span>
          <span className="font-mono">{percent}%</span>
        </div>
        <Progress value={percent} />
      </div>

      <div className="rounded-lg border border-border p-3 text-sm">
        <p className="font-medium">{extraction.fields.title}</p>
        <p className="text-muted-foreground">
          {bookingTypeLabel(extraction.fields.type)} ·{" "}
          {extraction.fields.startLocal.replace("T", " ")}
        </p>
        {/*
          Rule 2, made visible: the extraction only ever returns an IATA
          code and a local time, never a timezone. Showing the resolved
          zone here — including when it fails — is what makes a wrong
          resolution visible instead of silently wrong everywhere downstream.
        */}
        <p className="mt-1 text-xs text-muted-foreground">
          Resolved zone:{" "}
          {resolvedStartZone ? (
            <span className="font-mono text-foreground">
              {resolvedStartZone}
            </span>
          ) : (
            <span className="text-destructive">
              could not be resolved from “{extraction.fields.startIata}”
            </span>
          )}
        </p>
      </div>

      {outcome === "auto-created" && (
        <p className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="size-4 shrink-0" />
          High confidence — booking created automatically.
        </p>
      )}
      {outcome === "flagged" && (
        <p className="flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400">
          <TriangleAlert className="size-4 shrink-0" />
          Booking created, but flagged
          <Badge
            variant="outline"
            className="border-amber-500 text-amber-700 dark:text-amber-400"
          >
            To verify
          </Badge>
          in the timeline.
        </p>
      )}
      {outcome === "manual-review" && (
        <p className="flex items-center gap-2 text-sm text-destructive">
          <Inbox className="size-4 shrink-0" />
          Confidence too low — sent to the review queue instead of being
          created. See{" "}
          <a href="/inbox" className="underline underline-offset-2">
            /inbox
          </a>
          .
        </p>
      )}
    </div>
  );
}

export function ImportBookingDialog({ tripId }: { tripId: string }) {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<RawIngestionSource>("email-text");
  const [rawText, setRawText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const importMutation = useImportBookingMutation();

  function resetInputs() {
    importMutation.reset();
    setRawText("");
    setFileName(null);
  }

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      resetInputs();
      setSource("email-text");
    }
  }

  function onSourceChange(next: string) {
    setSource(next as RawIngestionSource);
    setRawText("");
    setFileName(null);
  }

  const raw = source === "email-text" ? rawText.trim() : (fileName ?? "");
  const canSubmit = raw.length > 0 && !importMutation.isPending;

  function onSubmit() {
    importMutation.mutate({ tripId, source, raw });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={
          <Button variant="outline">
            <FileUp />
            Import a booking
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import a booking</DialogTitle>
          <DialogDescription>
            The extraction below is simulated — no file is really parsed and no
            LLM is called in this phase.
          </DialogDescription>
        </DialogHeader>

        {importMutation.data ? (
          <>
            <ResultPanel result={importMutation.data} />
            <DialogFooter>
              <Button variant="outline" onClick={resetInputs}>
                Import another
              </Button>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <Tabs
              value={source}
              onValueChange={(value) => onSourceChange(value as string)}
            >
              <TabsList className="w-full">
                <TabsTrigger value="email-text" className="flex-1">
                  <Mail /> Email text
                </TabsTrigger>
                <TabsTrigger value="pdf" className="flex-1">
                  <FileUp /> PDF
                </TabsTrigger>
                <TabsTrigger value="screenshot" className="flex-1">
                  <ScanLine /> Screenshot
                </TabsTrigger>
              </TabsList>

              <TabsContent value="email-text" className="mt-3">
                <Textarea
                  placeholder="Paste the confirmation email's raw text here…"
                  value={rawText}
                  onChange={(event) => setRawText(event.target.value)}
                  className="min-h-32"
                />
              </TabsContent>

              <TabsContent value="pdf" className="mt-3">
                <FileDropZone
                  accept="application/pdf"
                  fileName={fileName}
                  onFile={(file) => setFileName(file?.name ?? null)}
                  label="Drop a PDF, or click to choose one"
                />
              </TabsContent>

              <TabsContent value="screenshot" className="mt-3">
                <FileDropZone
                  accept="image/*"
                  fileName={fileName}
                  onFile={(file) => setFileName(file?.name ?? null)}
                  label="Drop a screenshot, or click to choose one"
                />
              </TabsContent>
            </Tabs>

            {importMutation.isPending && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Analysing…
              </p>
            )}

            {importMutation.isError && (
              <p className="text-sm text-destructive">
                {importMutation.error.message}
              </p>
            )}

            <DialogFooter>
              <Button onClick={onSubmit} disabled={!canSubmit}>
                {importMutation.isPending ? "Analysing…" : "Analyse"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
