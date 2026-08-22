"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Bug, PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  isForceMockEmptyEnabled,
  isForceMockErrorEnabled,
  setForceMockEmpty,
  setForceMockError,
} from "@/lib/api/client";

// Dev-only: the mock API otherwise always succeeds with a fixed dataset,
// so there'd be no way to see loading/error/empty states in the browser
// without flipping something. These toggles flip lib/api/client's module
// flags and invalidate every query so the effect is visible immediately.
//
// Lives inside the coral top bar now (previously the old sidebar header).
// Icon-only + low-opacity by default so it reads as a stray dev affordance,
// not a feature — the semantic button variants (destructive/secondary) are
// tuned for the light page background and would clash on coral, so the
// toggled state is a plain white-on-white-wash treatment instead.
export function MockControls() {
  const queryClient = useQueryClient();
  const [error, setError] = useState(() => isForceMockErrorEnabled());
  const [empty, setEmpty] = useState(() => isForceMockEmptyEnabled());

  function toggleError() {
    const next = !error;
    setForceMockError(next);
    setError(next);
    void queryClient.invalidateQueries();
  }

  function toggleEmpty() {
    const next = !empty;
    setForceMockEmpty(next);
    setEmpty(next);
    void queryClient.invalidateQueries();
  }

  return (
    <div className="flex items-center gap-0.5">
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={toggleError}
        title="Force the mock API to fail"
        aria-pressed={error}
        className={cn(
          "text-white/60 hover:bg-white/10 hover:text-white",
          error && "bg-white/20 text-white hover:bg-white/25",
        )}
      >
        <Bug />
        <span className="sr-only">Force mock error</span>
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={toggleEmpty}
        title="Force the mock API to return no data"
        aria-pressed={empty}
        className={cn(
          "text-white/60 hover:bg-white/10 hover:text-white",
          empty && "bg-white/20 text-white hover:bg-white/25",
        )}
      >
        <PackageOpen />
        <span className="sr-only">Force mock empty state</span>
      </Button>
    </div>
  );
}
