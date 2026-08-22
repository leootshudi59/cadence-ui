import "server-only";
import { clientEnvSchema } from "./client";

// The "server-only" import above makes the bundler throw at build time if
// this module ends up in a client component's dependency graph — a secret
// leaking into the browser bundle must fail loudly, not silently ship.
//
// No server-only secrets exist yet (cadence-api has no auth/session flow
// this session). serverEnv is a strict superset of clientEnv so every var
// validated for the client stays available server-side too.
const serverEnvSchema = clientEnvSchema.extend({});

export const serverEnv = serverEnvSchema.parse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
});
