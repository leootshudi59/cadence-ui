"use client";

import { useId } from "react";
import { FileUp } from "lucide-react";

/** A mock drop zone — no real file upload or parsing happens anywhere in this phase, only the chosen file's name is kept. */
export function FileDropZone({
  label,
  accept,
  fileName,
  onFile,
}: {
  label: string;
  accept: string;
  fileName: string | null;
  onFile: (file: File | undefined) => void;
}) {
  const inputId = useId();
  return (
    <label
      htmlFor={inputId}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        onFile(event.dataTransfer.files[0]);
      }}
      className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground transition-colors hover:bg-muted/50"
    >
      <FileUp className="size-5" />
      {fileName ? (
        <span className="font-medium text-foreground">{fileName}</span>
      ) : (
        <span>{label}</span>
      )}
      <input
        id={inputId}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => onFile(event.target.files?.[0])}
      />
    </label>
  );
}
