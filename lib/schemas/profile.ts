import { z } from "zod";

// What the "Complete your profile" screen asks for: only what the API
// requires (a traveler needs a first and a last name, a profile needs a
// display name). Bounds mirror the generated contract (openapi/cadence-api.json).
export const completeProfileSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "Enter your first name")
    .max(120, "That is too long (120 characters at most)"),
  lastName: z
    .string()
    .trim()
    .min(1, "Enter your last name")
    .max(120, "That is too long (120 characters at most)"),
  // Optional on screen: left empty, it becomes "first last".
  displayName: z
    .string()
    .trim()
    .max(120, "That is too long (120 characters at most)"),
});

export type CompleteProfileFormValues = z.infer<typeof completeProfileSchema>;

/** The display name the API receives: what was typed, else "first last" (120 at most). */
export function resolveDisplayName(values: CompleteProfileFormValues): string {
  const typed = values.displayName.trim();
  return (typed || `${values.firstName} ${values.lastName}`).slice(0, 120);
}
