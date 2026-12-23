"use client";

// Leaflet touches `window` at import time, so this module must only ever be
// loaded client-side (see app/trips/[id]/page.tsx's `dynamic(..., { ssr:
// false })` import) — never imported statically from a Server Component.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import {
  bookingTypeLabel,
  type ViolationSeverity,
} from "@/lib/api/http/adapters/booking";
import type { MapPoint } from "@/lib/trip-map";
import {
  BOOKING_TYPE_MARKER_LABEL,
  markerColorForBooking,
} from "@/lib/booking-map-style";
import { SEVERITY_STYLES } from "@/components/violations/severity-style";
import { cn } from "@/lib/utils";

function markerIcon(color: string, label: string) {
  return L.divIcon({
    className: "",
    html: `<div style="background:${color};width:26px;height:26px;border-radius:9999px;border:2px solid white;box-shadow:0 1px 3px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;color:white;font:700 12px system-ui,sans-serif;">${label}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -15],
  });
}

const ROLE_LABEL: Record<MapPoint["role"], string> = {
  start: "Start",
  end: "End",
  both: "Start and end",
};

/**
 * Plots every booking END the API gave coordinates for (`MapPoint`). No-API-key
 * OSM raster tiles — chosen so the map needs no sign-up (see CADENCE.md).
 * Markers are colored by booking type, or by worst violation severity when the
 * booking has one; the type letter always shows too, so color is never the
 * only signal. Bookings without coordinates are never passed in here — the
 * caller lists them separately instead of silently dropping them.
 */
export function TripMap({
  points,
  severityByBookingId,
  className,
}: {
  points: MapPoint[];
  severityByBookingId: Map<string, ViolationSeverity>;
  className?: string;
}) {
  const bounds = L.latLngBounds(
    points.map((p): [number, number] => [p.lat, p.lng]),
  );

  return (
    <MapContainer
      bounds={bounds}
      boundsOptions={{ padding: [32, 32], maxZoom: 15 }}
      scrollWheelZoom={false}
      className={cn("z-0", className)}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {points.map((point) => {
        const severity = severityByBookingId.get(point.bookingId);
        const color = markerColorForBooking(point.type, severity);
        return (
          <Marker
            key={point.key}
            position={[point.lat, point.lng]}
            icon={markerIcon(color, BOOKING_TYPE_MARKER_LABEL[point.type])}
            title={`${point.title} (${ROLE_LABEL[point.role]})`}
          >
            <Popup>
              <p className="font-medium">{point.title}</p>
              <p className="text-muted-foreground">
                {bookingTypeLabel(point.type)} · {ROLE_LABEL[point.role]}
              </p>
              {severity && (
                <p className="mt-1 font-medium" style={{ color }}>
                  {SEVERITY_STYLES[severity].label} violation
                </p>
              )}
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
