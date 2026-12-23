import type { components } from "@/lib/api/generated/schema";
import { fromIso } from "@/lib/time";

// The ONE place where the generated booking and violation types become the
// view models the trip components render (as adapters/trip.ts does for trips).
// Components import these types, never the generated schema and never the
// hand-written lib/api/types.ts.

type Schemas = components["schemas"];

export type BookingDto = Schemas["GetBookingResponseDto_Output"];
export type ViolationDto =
  Schemas["ListTripViolationsResponseDto_Output"][number];
export type BookingTravelerDto =
  Schemas["GetBookingTravelerResponseDto_Output"];

export type BookingType = BookingDto["type"];
export type BookingStatus = BookingDto["status"];
export type ViolationSeverity = ViolationDto["severity"];
export type ViolationAnchor = NonNullable<ViolationDto["anchor"]>;

/** The six types the API can create (the five non-flight ones carry no details yet). */
export const BOOKING_TYPES = [
  "flight",
  "train",
  "lodging",
  "activity",
  "restaurant",
  "transport",
] as const satisfies readonly BookingType[];

const BOOKING_TYPE_LABEL: Readonly<Record<BookingType, string>> = {
  flight: "Flight",
  train: "Train",
  lodging: "Lodging",
  activity: "Activity",
  restaurant: "Restaurant",
  transport: "Transport",
};

export function bookingTypeLabel(type: BookingType): string {
  return BOOKING_TYPE_LABEL[type];
}

export const BOOKING_STATUS_LABEL: Readonly<Record<BookingStatus, string>> = {
  confirmed: "Confirmed",
  pending: "Pending",
  cancelled: "Cancelled",
};

// --- flights ---------------------------------------------------------------
// The API's flight details already carry what the screens need (each endpoint
// has its own airport name, city and IANA zone, resolved by the server), so
// the view IS that shape: one type, named here once.

type FlightDetailsDto = Extract<BookingDto["details"], { type: "flight" }>;
export type FlightDetailsView = FlightDetailsDto;
export type FlightLegView = FlightDetailsDto["segments"][number];
export type FlightEndpointView = FlightLegView["departure"];
export type FlightLegTravelerView = FlightLegView["travelers"][number];
export type FlightCheckInStatus = NonNullable<
  FlightLegTravelerView["checkInStatus"]
>;

// --- bookings --------------------------------------------------------------

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface BookingView {
  id: string;
  tripId: string;
  type: BookingType;
  title: string;
  providerName: string | null;
  confirmationNumber: string | null;
  status: BookingStatus;
  /** The API's `verificationStatus: "needs-review"`. */
  needsVerification: boolean;
  /**
   * Local wall-clock time AT THE PLACE ("YYYY-MM-DDTHH:mm:ss"), derived from
   * the API's UTC instant and the zone it resolved for that endpoint: never
   * the viewer's zone. Resolve with lib/time (`fromLocal`).
   */
  startLocal: string;
  ianaZone: string;
  /** Null when the booking has no end (a restaurant slot, say). */
  endLocal: string | null;
  /** The end may be somewhere else than the start (a flight). */
  endIanaZone: string | null;
  /** Set only for a flight. */
  flight: FlightDetailsView | null;
  /**
   * Where each END of the booking is, exactly as the API returned it
   * (`startCoordinates` / `endCoordinates`: a place's own coordinates, else the
   * ones the caller gave for a point with no place; a flight gives its first
   * departure's and last arrival's airports). Null when the API has none:
   * nothing is ever filled in from anywhere else.
   */
  startCoordinates: Coordinates | null;
  endCoordinates: Coordinates | null;
}

const LOCAL_FORMAT = "yyyy-LL-dd'T'HH:mm:ss";

function localAt(instantIso: string, ianaZone: string): string {
  return fromIso(instantIso, ianaZone).toFormat(LOCAL_FORMAT);
}

function toCoordinates(
  dto: BookingDto["startCoordinates"],
): Coordinates | null {
  return dto === null ? null : { lat: dto.latitude, lng: dto.longitude };
}

export function toBookingView(dto: BookingDto): BookingView {
  return {
    id: dto.id,
    tripId: dto.tripId,
    type: dto.type,
    title: dto.title,
    providerName: dto.providerName,
    confirmationNumber: dto.confirmationNumber,
    status: dto.status,
    needsVerification: dto.verificationStatus === "needs-review",
    startLocal: localAt(dto.startAt, dto.startIanaZone),
    ianaZone: dto.startIanaZone,
    endLocal:
      dto.endAt !== null && dto.endIanaZone !== null
        ? localAt(dto.endAt, dto.endIanaZone)
        : null,
    endIanaZone: dto.endAt !== null ? dto.endIanaZone : null,
    flight: dto.details?.type === "flight" ? dto.details : null,
    startCoordinates: toCoordinates(dto.startCoordinates),
    endCoordinates: toCoordinates(dto.endCoordinates),
  };
}

/** In the order the API returns them (by start time). */
export function toBookingViews(dtos: readonly BookingDto[]): BookingView[] {
  return dtos.map(toBookingView);
}

// --- violations ------------------------------------------------------------

/**
 * The API's own violation, untouched: its rule id (`A.NIGHT_WITHOUT_LODGING`,
 * `B.CONNECTION_TOO_SHORT`…), its severity, its message and suggestion, the
 * travelers and bookings it concerns, and the `anchor` saying WHERE it
 * belongs (a date, a date range, a booking or an instant in a zone). The API
 * already orders them (severity, anchor time, rule id); that order is kept.
 */
export type ViolationView = ViolationDto;

export function toViolationViews(
  dtos: readonly ViolationDto[],
): ViolationView[] {
  return [...dtos];
}

// blocking > warning > info
export const SEVERITY_RANK: Readonly<Record<ViolationSeverity, number>> = {
  blocking: 0,
  warning: 1,
  info: 2,
};

/** The most severe violation's severity, or undefined if there are none. */
export function worstSeverity(
  violations: readonly { severity: ViolationSeverity }[],
): ViolationSeverity | undefined {
  let worst: ViolationSeverity | undefined;
  for (const violation of violations) {
    if (!worst || SEVERITY_RANK[violation.severity] < SEVERITY_RANK[worst]) {
      worst = violation.severity;
    }
  }
  return worst;
}
