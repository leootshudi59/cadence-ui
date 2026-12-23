import type { components } from "@/lib/api/generated/schema";
import { ApiError } from "./errors";

/**
 * THE one table that turns an API error `code` into a sentence for the user.
 * Every screen that writes to the API (trips, bookings) goes through
 * `resolveApiError`; nothing reads the API's error TEXT to decide anything
 * (the text is only ever shown, as a last resort, for a code this table does
 * not know yet).
 *
 * The table is a `Record` over the generated code enum: when the API adds a
 * code, regenerating the client (`pnpm gen:api`) makes this file fail to
 * compile until the new code has a sentence. The sign-in and sign-up screens
 * do NOT use it: they keep their deliberately generic messages
 * (`lib/session/messages.ts`), so the auth codes below exist only for
 * completeness.
 */
export type ApiErrorCode = NonNullable<
  components["schemas"]["ErrorResponseDto"]["code"]
>;

interface CodeMessage {
  /** Shown at the top of a form, or wherever there is no input to blame. */
  message: string;
  /** Shown instead under the input the API's `field` points at (shorter, it sits next to the input). */
  onField?: string;
}

export const API_ERROR_MESSAGES: Readonly<Record<ApiErrorCode, CodeMessage>> = {
  // 400: the request itself
  VALIDATION_FAILED: {
    message: "Some of these values are missing or not valid.",
    onField: "This value is missing or not valid.",
  },
  MALFORMED_REQUEST: {
    message: "The request could not be read. Reload the page and try again.",
  },
  TRAVELERS_REQUIRED: { message: "Assign at least one traveler." },
  TRAVELERS_NOT_ALLOWED_FOR_FLIGHT: {
    message: "A flight's travelers are set on its legs.",
  },
  TRAVELER_DUPLICATED: { message: "The same traveler is listed twice." },
  PASSWORD_REJECTED: { message: "This password is not accepted." },
  EMAIL_REJECTED: { message: "This email address is not accepted." },
  // 403
  FORBIDDEN: {
    message: "You are not allowed to make this change on this trip.",
  },
  // 404
  NOT_FOUND: { message: "This no longer exists, or you cannot see it." },
  TRIP_NOT_FOUND: {
    message: "This trip no longer exists, or you cannot see it.",
  },
  BOOKING_NOT_FOUND: {
    message: "This booking no longer exists, or you cannot see it.",
  },
  BOOKING_TRAVELER_NOT_FOUND: {
    message: "This traveler is no longer assigned to the booking.",
  },
  PARTICIPANT_NOT_FOUND: {
    message: "This participant is no longer on the trip.",
  },
  TRAVELER_NOT_FOUND: {
    message: "This traveler no longer exists, or you cannot see them.",
  },
  PROFILE_NOT_FOUND: { message: "Your profile is not set up yet." },
  // 409
  TRAVELER_REQUIRED: {
    message: "Your account has no traveler profile yet. Complete it first.",
  },
  TRAVELER_ALREADY_PARTICIPANT: {
    message: "This traveler is already on the trip with different settings.",
  },
  TRAVELER_ALREADY_ASSIGNED: {
    message: "This traveler is already assigned to the booking differently.",
  },
  CONFIRMATION_NUMBER_TAKEN: {
    message: "This confirmation number is already used on this trip.",
  },
  ACCOUNT_ALREADY_LINKED: {
    message: "This account is already linked to a traveler.",
  },
  // 422
  DATE_RANGE_INVALID: {
    message: "The end date must be on or after the start date.",
  },
  BUDGET_INCOMPLETE: {
    message: "A budget needs both an amount and a currency, or neither.",
  },
  IATA_CODE_UNKNOWN: {
    message: "No airport has this code. Check the 3 letters.",
  },
  COORDINATES_NO_ZONE: {
    message:
      "No time zone exists at these coordinates (open water, perhaps). Pick a point on land.",
  },
  COORDINATES_AMBIGUOUS_ZONE: {
    message:
      "These coordinates sit in more than one time zone. Move the point a little, or use an airport code.",
  },
  DESTINATION_NO_NEARBY_PLACE: {
    message:
      "No known place lies within 50 km of these coordinates to name the destination. Use an airport code instead.",
  },
  LOCATION_UNUSABLE: {
    message: "This place has no usable city, country or time zone.",
  },
  LOCAL_TIME_INVALID: {
    message:
      "This time does not exist at that place (a clock change skips it). Pick another time.",
  },
  SCHEDULE_REQUIRED: {
    message: "A booking of this type needs a start time and a location.",
  },
  SCHEDULE_END_BEFORE_START: {
    message: "The end must not be before the start.",
  },
  CONFIRMATION_NUMBER_MISMATCH: {
    message: "The confirmation number and the booking reference must match.",
  },
  FLIGHT_SEGMENT_REQUIRED: { message: "A flight needs at least one leg." },
  FLIGHT_ARRIVAL_BEFORE_DEPARTURE: {
    message:
      "This leg arrives before it departs. Both times are local to their own airport.",
  },
  FLIGHT_SEGMENTS_OUT_OF_ORDER: {
    message: "The legs overlap or are out of order.",
  },
  FLIGHT_CHECK_IN_AFTER_DEPARTURE: {
    message: "Check-in opens after the leg departs.",
  },
  FLIGHT_SCHEDULE_NOT_EDITABLE: {
    message: "A flight's times change only through its legs.",
  },
  BOOKING_TYPE_CHANGE_NEEDS_SCHEDULE: {
    message: "Changing a flight into another type needs a new schedule.",
  },
  BOOKING_DETAILS_UNREADABLE: {
    message:
      "This booking's stored details cannot be read, so it cannot be changed.",
  },
  TRAVELER_NOT_ON_TRIP: { message: "This traveler is not on the trip." },
  EMAIL_CLAIM_INVALID: {
    message: "Your session carries no valid email. Sign in again.",
  },
  HOME_ZONE_INVALID: { message: "This home time zone is not valid." },
};

/** The sentences for failures that never carry a code (status only). */
const TRANSPORT_MESSAGES = {
  network: "Could not reach the server. Check your connection and retry.",
  rateLimited: "Too many attempts. Try again later.",
  signedOut: "Your session has ended. Sign in again.",
} as const;

export interface ResolvedApiError {
  /** What to show: the table's sentence, or (unknown code) the API's own text. */
  message: string;
  /** The API's code, when it sent one this table knows. */
  code: ApiErrorCode | undefined;
  /**
   * The request-body path of the input at fault, as the API sent it
   * (`schedule.start.location.iataCode`, `endDate`, `travelers[1].travelerId`).
   * Undefined when the API named none, or when the code is unknown (an unknown
   * code goes to the top of the form with the API's text).
   */
  field: string | undefined;
}

function isKnownCode(code: string): code is ApiErrorCode {
  return Object.hasOwn(API_ERROR_MESSAGES, code);
}

/**
 * The one reading of a failed write: its sentence, its code and the input it
 * points at. `fallback` is the sentence for a failure that says nothing more
 * (a 5xx, an unreadable answer).
 */
export function resolveApiError(
  error: unknown,
  fallback: string,
): ResolvedApiError {
  if (!(error instanceof ApiError)) {
    return { message: fallback, code: undefined, field: undefined };
  }

  const body = error.body;
  if (body?.code !== undefined) {
    if (isKnownCode(body.code)) {
      return {
        message: API_ERROR_MESSAGES[body.code].message,
        code: body.code,
        field: body.field,
      };
    }
    // A code from a newer API: its own text, at the top, nothing guessed.
    return { message: body.error, code: undefined, field: undefined };
  }

  switch (error.kind) {
    case "network":
      return {
        message: TRANSPORT_MESSAGES.network,
        code: undefined,
        field: undefined,
      };
    case "rate_limited":
      return {
        message: TRANSPORT_MESSAGES.rateLimited,
        code: undefined,
        field: undefined,
      };
    case "unauthorized":
      return {
        message: TRANSPORT_MESSAGES.signedOut,
        code: undefined,
        field: undefined,
      };
    default:
      return { message: fallback, code: undefined, field: undefined };
  }
}

/** The sentence to show UNDER an input (shorter than the top-of-form one when the table has both). */
export function messageOnField(resolved: ResolvedApiError): string {
  return resolved.code === undefined
    ? resolved.message
    : (API_ERROR_MESSAGES[resolved.code].onField ?? resolved.message);
}

export interface PlacedApiError extends ResolvedApiError {
  /** What to show at the top of the form, or null when it landed on an input. */
  top: string | null;
}

/**
 * Puts a failed write where the user can fix it: under the input the API's
 * `field` names, when this form has such an input (`fieldFor` decides, given
 * the API's path and code), else as the message for the top of the form. The
 * form passes its own `fieldFor` and its `setFieldError` (react-hook-form's
 * `setError`); everything about WHAT the error says stays in the table above.
 */
export function placeApiError<TField extends string>(options: {
  error: unknown;
  fallback: string;
  fieldFor: (
    path: string | undefined,
    code: ApiErrorCode | undefined,
  ) => TField | null;
  setFieldError: (field: TField, message: string) => void;
}): PlacedApiError {
  const resolved = resolveApiError(options.error, options.fallback);
  const target = options.fieldFor(resolved.field, resolved.code);
  if (target === null) return { ...resolved, top: resolved.message };
  options.setFieldError(target, messageOnField(resolved));
  return { ...resolved, top: null };
}
