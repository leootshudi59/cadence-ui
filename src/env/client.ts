import { z } from "zod";

// Parsed at module load: a missing/invalid var fails the process
// immediately instead of surfacing as a runtime crash deep in a component.
//
// Client-safe only: NEXT_PUBLIC_-prefixed vars, which Next.js inlines into
// the browser bundle at build time regardless. Safe to import from client
// components. Secrets belong in ./server.ts, never here.
export const clientEnvSchema = z.object({
  NEXT_PUBLIC_API_URL: z.url(),
});

export const clientEnv = clientEnvSchema.parse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
});
