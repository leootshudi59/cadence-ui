"use client";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/states/error-state";
import { SignedInCheck } from "@/components/health/signed-in-check";
import { ApiError } from "@/lib/api/http/errors";
import { useHealthQuery } from "@/lib/api/http/health";
import { formatDateTime, fromIso } from "@/lib/time";
import { clientEnv } from "@/src/env/client";

// Not linked from the nav: a diagnostic page, reached by URL. It proves the
// whole F1a chain — validated env -> generated, typed client -> TanStack
// Query -> render — against the public GET /health.

function failureMessage(error: Error): string {
  if (error instanceof ApiError) {
    return error.kind === "network"
      ? `${error.message} at ${clientEnv.NEXT_PUBLIC_API_URL}. It is not running, or the browser blocked the call (CORS).`
      : `${error.message} (${error.kind}, HTTP ${error.status}).`;
  }
  return error.message;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-all">{value}</dd>
    </div>
  );
}

export default function HealthPage() {
  const healthQuery = useHealthQuery();

  const state = healthQuery.isPending
    ? "loading"
    : healthQuery.isError
      ? "error"
      : "success";

  return (
    <div className="flex flex-col gap-6 py-6" data-state={state}>
      <h1 className="text-2xl font-semibold">API health</h1>

      {state === "loading" && (
        <Card className="max-w-md" aria-busy="true">
          <CardHeader>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
      )}

      {state === "error" && healthQuery.error && (
        <ErrorState
          message={failureMessage(healthQuery.error)}
          onRetry={() => void healthQuery.refetch()}
        />
      )}

      {state === "success" && healthQuery.data && (
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              cadence-api
              <Badge variant={healthQuery.data.ok ? "default" : "destructive"}>
                {healthQuery.data.ok ? "Reachable" : "Reports a problem"}
              </Badge>
            </CardTitle>
            <CardDescription>
              Answer of <code>GET /health</code>, read through the generated
              client.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <dl className="flex flex-col gap-2">
              <Row label="API base URL" value={clientEnv.NEXT_PUBLIC_API_URL} />
              <Row
                label="Server time"
                value={`${formatDateTime(fromIso(healthQuery.data.at, "utc"))} UTC`}
              />
              <Row
                label="Round trip"
                value={`${healthQuery.data.roundTripMs} ms`}
              />
            </dl>
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              disabled={healthQuery.isFetching}
              onClick={() => void healthQuery.refetch()}
            >
              {healthQuery.isFetching ? "Checking…" : "Check again"}
            </Button>
          </CardContent>
        </Card>
      )}

      <SignedInCheck />
    </div>
  );
}
