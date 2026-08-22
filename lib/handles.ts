/** Strips a leading "@", trims, and lowercases — the canonical stored/compared form. */
export function normalizeHandle(input: string): string {
  return input.trim().replace(/^@/, "").toLowerCase();
}

/** The display form — normalizeHandle's inverse for rendering, never stored this way. */
export function formatHandle(handle: string): string {
  return `@${handle}`;
}
