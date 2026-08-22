import { fromLocal, now } from "@/lib/time";
import type { DocumentType, Trip } from "@/lib/api/types";

const DOCUMENT_TYPE_LABEL: Record<DocumentType, string> = {
  passport: "Passport",
  "id-card": "ID card",
  visa: "Visa",
  ehic: "EHIC",
  insurance: "Insurance",
  licence: "Licence",
  "vaccination-record": "Vaccination record",
};

export function documentTypeLabel(type: DocumentType): string {
  return DOCUMENT_TYPE_LABEL[type];
}

export type DocumentExpiryStatus = "expired" | "expiring-soon" | "valid";

const EXPIRING_SOON_DAYS = 90;

/**
 * Expiry status relative to today. "Today" is answered in `viewerZone` (the
 * viewer's own zone, e.g. lib/time.browserZone()) — like a calendar's "today"
 * marker, this is a question about whoever is looking at the screen, not
 * about any place a document belongs to.
 */
export function documentExpiryStatus(
  expiryDate: string,
  viewerZone: string,
): DocumentExpiryStatus {
  const expiry = fromLocal({
    local: `${expiryDate}T00:00:00`,
    ianaZone: viewerZone,
  });
  const today = now(viewerZone).startOf("day");
  const daysUntilExpiry = expiry.diff(today, "days").days;
  if (daysUntilExpiry < 0) return "expired";
  if (daysUntilExpiry <= EXPIRING_SOON_DAYS) return "expiring-soon";
  return "valid";
}

const REQUIRED_MONTHS_AFTER_RETURN = 6;

export interface PassportReturnMargin {
  /** Fractional months between the passport's expiry and the trip's return date — negative means it expires BEFORE the trip even ends. */
  monthsAfterReturn: number;
  /** Family C's rule: the passport must still be valid at least 6 months after the return date. */
  satisfiesSixMonthRule: boolean;
}

/** The margin PRODUCT.md's Family C passport rule cares about — the raw expiry date alone doesn't tell you whether it's enough. */
export function passportReturnMargin(
  expiryDate: string,
  tripEndDate: string,
  ianaZone: string,
): PassportReturnMargin {
  const expiry = fromLocal({ local: `${expiryDate}T00:00:00`, ianaZone });
  const returnDate = fromLocal({ local: `${tripEndDate}T00:00:00`, ianaZone });
  const monthsAfterReturn = expiry.diff(returnDate, "months").months;
  return {
    monthsAfterReturn,
    satisfiesSixMonthRule: monthsAfterReturn >= REQUIRED_MONTHS_AFTER_RETURN,
  };
}

/**
 * The soonest trip (by return date) this traveler is on that hasn't ended
 * yet, in `viewerZone` — the trip a document check is most urgently relevant
 * to. Undefined if the traveler has no upcoming trip, in which case the
 * caller should show the plain expiry status only, never fabricate a margin.
 */
export function nearestUpcomingTrip(
  trips: Trip[],
  travelerId: string,
  viewerZone: string,
): Trip | undefined {
  const today = now(viewerZone).startOf("day");
  return trips
    .filter(
      (trip) =>
        trip.travelerIds.includes(travelerId) &&
        fromLocal({
          local: `${trip.endDate}T00:00:00`,
          ianaZone: viewerZone,
        }) >= today,
    )
    .sort((a, b) => a.endDate.localeCompare(b.endDate))[0];
}
