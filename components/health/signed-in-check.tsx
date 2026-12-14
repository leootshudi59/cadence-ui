"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/use-auth";
import { ErrorState } from "@/components/states/error-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/http/errors";
import { useSignedInTripsCheck } from "@/lib/api/http/trips";
import { LOGIN_PATH } from "@/lib/session/config";
import { cn } from "@/lib/utils";

function failureMessage(error: Error): string {
  if (error instanceof ApiError) {
    return error.kind === "network"
      ? `${error.message}. It is not running, or the browser blocked the call (CORS).`
      : `${error.message} (${error.kind}, HTTP ${error.status}).`;
  }
  return error.message;
}

function Section({
  state,
  children,
}: {
  state: "loading" | "signed-out" | "success" | "error";
  children: React.ReactNode;
}) {
  return (
    <section
      className="flex flex-col gap-4"
      data-signed-in-state={state}
      aria-labelledby="signed-in-check-title"
    >
      <h2 id="signed-in-check-title" className="text-lg font-semibold">
        Signed-in check
      </h2>
      {children}
    </section>
  );
}

function LoadingCard() {
  return (
    <Card className="max-w-md" aria-busy="true">
      <CardHeader>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-64" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-4 w-full" />
      </CardContent>
    </Card>
  );
}

/**
 * Proves the first authenticated call: `GET /trips` through the API client
 * with the session's bearer token. An empty list is a perfectly good answer —
 * what is being shown is that the API accepted the token.
 *
 * The query lives in a child that is only MOUNTED once signed in, so a signed-
 * out visit (or a sign-out) leaves no query behind in the cache.
 */
export function SignedInCheck() {
  const { status } = useAuth();

  if (status === "loading") {
    return (
      <Section state="loading">
        <LoadingCard />
      </Section>
    );
  }

  if (status === "unauthenticated") {
    return (
      <Section state="signed-out">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Not signed in</CardTitle>
            <CardDescription>
              This check calls <code>GET /trips</code>, which needs a session.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href={LOGIN_PATH}
              className={cn(buttonVariants({ size: "sm" }))}
            >
              Sign in
            </Link>
          </CardContent>
        </Card>
      </Section>
    );
  }

  return <SignedInTripsResult />;
}

function SignedInTripsResult() {
  const tripsQuery = useSignedInTripsCheck();

  const state = tripsQuery.isPending
    ? "loading"
    : tripsQuery.isError
      ? "error"
      : "success";

  return (
    <Section state={state}>
      {state === "loading" && <LoadingCard />}

      {state === "error" && tripsQuery.error && (
        <ErrorState
          message={failureMessage(tripsQuery.error)}
          onRetry={() => void tripsQuery.refetch()}
        />
      )}

      {state === "success" && tripsQuery.data && (
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              GET /trips
              <Badge>Authenticated</Badge>
            </CardTitle>
            <CardDescription>
              The API accepted the access token held in memory.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-sm">
              {tripsQuery.data.length === 0
                ? "The list is empty — nothing to show yet, and that is fine."
                : `${tripsQuery.data.length} trip${tripsQuery.data.length === 1 ? "" : "s"} returned.`}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              disabled={tripsQuery.isFetching}
              onClick={() => void tripsQuery.refetch()}
            >
              {tripsQuery.isFetching ? "Checking…" : "Check again"}
            </Button>
          </CardContent>
        </Card>
      )}
    </Section>
  );
}
