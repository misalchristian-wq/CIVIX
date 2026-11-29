/**
 * Main Civic Dispatch Origin Hub:
 * Panabo City Hall — 7MMC+CV7, Barangay J.P. Laurel, Panabo City, Davao del Norte
 */
export const PANABO_CITY_HALL = {
  name: "Panabo City Hall (Main Dispatch Hub)",
  address: "7MMC+CV7, Barangay J.P. Laurel, Panabo City, Davao del Norte",
  lat: 7.283503,
  lng: 125.67205,
} as const;

/**
 * Checks whether NEXT_PUBLIC_MAPBOX_TOKEN is a real Mapbox token
 * (and not the .env.example placeholder).
 */
export function getActiveMapboxToken(): string | null {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN?.trim();
  if (!token) return null;
  if (token.includes("your-mapbox") || token.length < 40) return null;
  return token;
}

/**
 * Fallback Panabo City coordinates for older text-only reports that were
 * submitted before GPS/pin-drop coordinates were saved.
 */
const PANABO_FALLBACK_POINTS: Array<{ lat: number; lng: number }> = [
  { lat: 7.3081, lng: 125.6842 }, // Brgy. New Visayas / City Center
  { lat: 7.3145, lng: 125.6795 }, // Brgy. Gredu
  { lat: 7.2974, lng: 125.6811 }, // Brgy. San Francisco
  { lat: 7.3032, lng: 125.6889 }, // Brgy. Sto. Niño
  { lat: 7.2918, lng: 125.6765 }, // Brgy. Salvacion
  { lat: 7.3192, lng: 125.6854 }, // Brgy. Cagangohan
];

export function resolveReportCoords(
  report: { id: string; latitude?: number | null; longitude?: number | null },
  index = 0
): { lat: number; lng: number; isApproximate: boolean } {
  if (
    typeof report.latitude === "number" &&
    typeof report.longitude === "number" &&
    !Number.isNaN(report.latitude) &&
    !Number.isNaN(report.longitude)
  ) {
    return {
      lat: report.latitude,
      lng: report.longitude,
      isApproximate: false,
    };
  }

  // Deterministic Panabo fallback coordinate based on index/id
  const pt = PANABO_FALLBACK_POINTS[index % PANABO_FALLBACK_POINTS.length];
  return { lat: pt.lat, lng: pt.lng, isApproximate: true };
}
