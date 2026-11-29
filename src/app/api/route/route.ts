import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";
import { getActiveMapboxToken, PANABO_CITY_HALL } from "@/lib/geo";

interface RouteResponsePayload {
  provider: "mapbox" | "osrm" | "straight-line";
  origin: { name: string; lat: number; lng: number };
  destination: { lat: number; lng: number };
  distanceMeters: number;
  durationSeconds: number;
  geometry: Array<[number, number]>; // [lat, lng] pairs for Leaflet Polyline
  steps: Array<{ instruction: string; distanceMeters: number }>;
}

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(request: Request) {
  try {
    const auth = await requireApiRole([
      "Maintenance Personnel",
      "Administrator",
      "Resident",
    ]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const destLat = Number(searchParams.get("destLat"));
    const destLng = Number(searchParams.get("destLng"));

    if (
      Number.isNaN(destLat) ||
      Number.isNaN(destLng) ||
      destLat < -90 ||
      destLat > 90 ||
      destLng < -180 ||
      destLng > 180
    ) {
      return NextResponse.json(
        { error: "Valid destLat and destLng query parameters are required." },
        { status: 400 }
      );
    }

    const originLat = PANABO_CITY_HALL.lat;
    const originLng = PANABO_CITY_HALL.lng;
    const mapboxToken = getActiveMapboxToken();

    // 1. Prefer Mapbox Directions API when a real Mapbox token is configured
    if (mapboxToken) {
      try {
        const mbUrl = `https://api.mapbox.com/directions/v5/mapbox/driving/${originLng},${originLat};${destLng},${destLat}?alternatives=false&geometries=geojson&steps=true&overview=full&access_token=${encodeURIComponent(mapboxToken)}`;
        const mbRes = await fetch(mbUrl, { cache: "no-store" });
        if (mbRes.ok) {
          const mbData = (await mbRes.json()) as {
            routes?: Array<{
              distance: number;
              duration: number;
              geometry: { coordinates: Array<[number, number]> };
              legs?: Array<{
                steps?: Array<{
                  distance: number;
                  maneuver?: { instruction?: string };
                }>;
              }>;
            }>;
          };
          const best = mbData.routes?.[0];
          if (best?.geometry?.coordinates?.length) {
            const payload: RouteResponsePayload = {
              provider: "mapbox",
              origin: {
                name: PANABO_CITY_HALL.name,
                lat: originLat,
                lng: originLng,
              },
              destination: { lat: destLat, lng: destLng },
              distanceMeters: Math.round(best.distance),
              durationSeconds: Math.round(best.duration),
              geometry: best.geometry.coordinates.map(([lng, lat]) => [
                lat,
                lng,
              ]),
              steps: (best.legs?.[0]?.steps ?? [])
                .filter((s) => s.maneuver?.instruction)
                .map((s) => ({
                  instruction: s.maneuver!.instruction!,
                  distanceMeters: Math.round(s.distance),
                })),
            };
            return NextResponse.json(payload);
          }
        }
      } catch {
        // Fall through to OSRM
      }
    }

    // 2. Real Panabo City Road Routing via OSRM (free OpenStreetMap shortest-path engine)
    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${originLng},${originLat};${destLng},${destLat}?overview=full&geometries=geojson&steps=true`;
      const osrmRes = await fetch(osrmUrl, { cache: "no-store" });
      if (osrmRes.ok) {
        const osrmData = (await osrmRes.json()) as {
          routes?: Array<{
            distance: number;
            duration: number;
            geometry: { coordinates: Array<[number, number]> };
            legs?: Array<{
              steps?: Array<{
                distance: number;
                name?: string;
                maneuver?: { type?: string; modifier?: string };
              }>;
            }>;
          }>;
        };
        const best = osrmData.routes?.[0];
        if (best?.geometry?.coordinates?.length) {
          const steps = (best.legs?.[0]?.steps ?? []).map((s) => {
            const action = s.maneuver?.type ?? "continue";
            const mod = s.maneuver?.modifier ? ` ${s.maneuver.modifier}` : "";
            const road = s.name ? ` onto ${s.name}` : "";
            const label =
              action === "depart"
                ? `Depart Panabo City Hall${road}`
                : action === "arrive"
                  ? "Arrive at reported infrastructure hazard"
                  : `${action.charAt(0).toUpperCase() + action.slice(1)}${mod}${road}`;
            return {
              instruction: label,
              distanceMeters: Math.round(s.distance),
            };
          });

          const payload: RouteResponsePayload = {
            provider: "osrm",
            origin: {
              name: PANABO_CITY_HALL.name,
              lat: originLat,
              lng: originLng,
            },
            destination: { lat: destLat, lng: destLng },
            distanceMeters: Math.round(best.distance),
            durationSeconds: Math.round(best.duration),
            geometry: best.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
            steps,
          };
          return NextResponse.json(payload);
        }
      }
    } catch {
      // Fall through to straight-line fallback
    }

    // 3. Offline / straight-line fallback
    const dist = Math.round(
      haversineMeters(originLat, originLng, destLat, destLng)
    );
    const payload: RouteResponsePayload = {
      provider: "straight-line",
      origin: {
        name: PANABO_CITY_HALL.name,
        lat: originLat,
        lng: originLng,
      },
      destination: { lat: destLat, lng: destLng },
      distanceMeters: dist,
      durationSeconds: Math.max(60, Math.round(dist / 8)),
      geometry: [
        [originLat, originLng],
        [destLat, destLng],
      ],
      steps: [
        {
          instruction: "Depart Panabo City Hall toward reported coordinates",
          distanceMeters: dist,
        },
        {
          instruction: "Arrive at reported infrastructure site",
          distanceMeters: 0,
        },
      ],
    };

    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to calculate route.",
      },
      { status: 500 }
    );
  }
}
