import { ApiError } from "./errors";

/**
 * Where a failed booking save should be shown. The API's 400 is only
 * `{ "error": "Validation failed" }` (no field), and its 422 is a sentence:
 * the only place it says WHICH field is an unresolvable location, which names
 * the airport code ("... for IATA code ZZZ") or says "coordinates". Those two
 * land on the matching inputs; everything else goes to the top of the form.
 */
export type BookingErrorTarget =
  | { kind: "iata"; code: string; message: string }
  | { kind: "coordinates"; message: string }
  | { kind: "confirmation"; message: string }
  | { kind: "form"; message: string };

export function classifyBookingError(error: unknown): BookingErrorTarget {
  if (!(error instanceof ApiError)) {
    // BookingSetupError carries its own sentence; anything else is unknown.
    const own =
      error instanceof Error && error.name === "BookingSetupError"
        ? error.message
        : "We could not save the booking. Try again.";
    return { kind: "form", message: own };
  }

  const apiMessage = error.body?.error ?? "";

  if (error.kind === "unprocessable") {
    const iata = /IATA code ([A-Z]{3})/.exec(apiMessage);
    if (iata?.[1]) {
      return {
        kind: "iata",
        code: iata[1],
        message: "We couldn't place this airport",
      };
    }
    if (/coordinates/i.test(apiMessage)) {
      return {
        kind: "coordinates",
        message: "We couldn't place these coordinates",
      };
    }
    // The API's own sentence ("Flight AY73 must arrive after it departs",
    // "Booking end must not be before its start"...): authored text, safe to show.
    return {
      kind: "form",
      message: apiMessage || "These details cannot be saved together.",
    };
  }

  if (error.kind === "conflict" && /confirmation number/i.test(apiMessage)) {
    return {
      kind: "confirmation",
      message: "This confirmation number is already used on this trip",
    };
  }

  switch (error.kind) {
    case "network":
      return {
        kind: "form",
        message: "Could not reach the server. Check your connection and retry.",
      };
    case "rate_limited":
      return { kind: "form", message: "Too many attempts. Try again later." };
    case "not_found":
    case "forbidden":
      return {
        kind: "form",
        message:
          "This trip or booking no longer exists, or you are not allowed to change it.",
      };
    default:
      break;
  }
  if (error.status === 400) {
    return {
      kind: "form",
      message:
        "Some of these values are not valid. Check the airport codes, dates and times.",
    };
  }
  return { kind: "form", message: "We could not save the booking. Try again." };
}
