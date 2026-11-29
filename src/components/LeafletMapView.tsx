"use client";

import { useEffect, useRef } from "react";
import type * as LeafletTypes from "leaflet";
import { getActiveMapboxToken, PANABO_CITY_HALL } from "@/lib/geo";
import { useTheme } from "./ThemeProvider";

import type { IssueCategory, ReportStatus } from "@/lib/constants";

export interface MapReportMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  category?: IssueCategory | string | null;
  status?: ReportStatus;
  isHighPriority: boolean;
  isSelected?: boolean;
}

function getCategoryIconSvg(category?: string | null): string {
  switch (category) {
    case "Road and Sidewalk":
      // Road / highway lane icon
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19 8 5"/><path d="M20 19 16 5"/><path d="M12 6v2"/><path d="M12 11v2"/><path d="M12 16v3"/></svg>`;
    case "Street Lighting":
      // Lightbulb icon
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>`;
    case "Drainage":
      // Water droplet icon
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`;
    case "Public Facilities":
      // Building / landmark icon
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>`;
    default:
      // Wrench / general maintenance icon
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`;
  }
}

function getMarkerStatusColor(status?: ReportStatus, isHighPriority?: boolean): string {
  if (status === "Resolved") return "#10B981"; // Green when resolved
  if (
    status === "In Progress" ||
    status === "Assigned" ||
    status === "Under Review"
  ) {
    return "#EAB308"; // Yellow when in progress / assigned / under review
  }
  if (status === "Declined") return "#64748B"; // Slate when declined
  return isHighPriority ? "#DC2626" : "#EF4444"; // Red for newly submitted
}

interface LeafletMapViewProps {
  markers?: MapReportMarker[];
  onSelectMarker?: (id: string) => void;
  routeCoords?: Array<[number, number]>;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickLocation?: (lat: number, lng: number) => void;
  showCityHallHub?: boolean;
  className?: string;
}

export function LeafletMapView({
  markers = [],
  onSelectMarker,
  routeCoords,
  pickedCoords,
  onPickLocation,
  showCityHallHub = true,
  className = "h-[460px] w-full",
}: LeafletMapViewProps) {
  const { theme, animationsEnabled } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletTypes.Map | null>(null);
  const tileLayerRef = useRef<LeafletTypes.TileLayer | null>(null);
  const overlayGroupRef = useRef<LeafletTypes.LayerGroup | null>(null);
  const leafletRef = useRef<typeof LeafletTypes | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const onPickRef = useRef(onPickLocation);
  const onSelectRef = useRef(onSelectMarker);

  onPickRef.current = onPickLocation;
  onSelectRef.current = onSelectMarker;

  // 1. Initialize Leaflet map once on mount
  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      const L = await import("leaflet");
      if (cancelled || !containerRef.current || mapRef.current) return;

      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        center: [PANABO_CITY_HALL.lat, PANABO_CITY_HALL.lng],
        zoom: 14,
        zoomControl: true,
      });

      const overlayGroup = L.layerGroup().addTo(map);
      mapRef.current = map;
      overlayGroupRef.current = overlayGroup;

      map.on("click", (e: LeafletTypes.LeafletMouseEvent) => {
        if (onPickRef.current) {
          onPickRef.current(
            Number(e.latlng.lat.toFixed(6)),
            Number(e.latlng.lng.toFixed(6))
          );
        }
      });

      // Trigger tile + overlay paint immediately
      updateTiles(L, map, theme);
      renderOverlays(L, map, overlayGroup);
    }

    initMap();

    return () => {
      cancelled = true;
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        overlayGroupRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateTiles(
    L: typeof LeafletTypes,
    map: LeafletTypes.Map,
    mode: "light" | "dark"
  ) {
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const mapboxToken = getActiveMapboxToken();
    const tileUrl = mapboxToken
      ? `https://api.mapbox.com/styles/v1/mapbox/${
          mode === "dark" ? "dark-v11" : "streets-v12"
        }/tiles/256/{z}/{x}/{y}@2x?access_token=${encodeURIComponent(mapboxToken)}`
      : mode === "dark"
        ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

    const attribution = mapboxToken
      ? "&copy; Mapbox &copy; OpenStreetMap"
      : "&copy; OpenStreetMap &copy; CARTO";

    tileLayerRef.current = L.tileLayer(tileUrl, {
      attribution,
      maxZoom: 19,
    }).addTo(map);
  }

  function renderOverlays(
    L: typeof LeafletTypes,
    map: LeafletTypes.Map,
    group: LeafletTypes.LayerGroup
  ) {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    group.clearLayers();
    const boundsPoints: Array<[number, number]> = [];

    // Main Dispatch Origin: Panabo City Hall
    if (showCityHallHub) {
      const hubIcon = L.divIcon({
        className: "civix-hq-marker",
        html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:#1D4ED8;border:3px solid #FFFFFF;box-shadow:0 4px 14px rgba(29,78,216,0.55);color:#FFFFFF;font-weight:800;font-size:11px;letter-spacing:0.04em;">HQ</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      L.marker([PANABO_CITY_HALL.lat, PANABO_CITY_HALL.lng], { icon: hubIcon })
        .bindTooltip(
          `<strong>Panabo City Hall</strong><br/><span style="font-size:11px;">Main Dispatch Origin</span>`,
          { direction: "top", offset: [0, -16] }
        )
        .addTo(group);

      boundsPoints.push([PANABO_CITY_HALL.lat, PANABO_CITY_HALL.lng]);
    }

    // Animated Shortest-Path Route Polyline + Gliding Dispatch Unit
    if (routeCoords && routeCoords.length >= 2) {
      // 1. Soft crimson glow halo
      L.polyline(routeCoords, {
        color: "#DC2626",
        weight: 12,
        opacity: 0.2,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);

      // 2. Solid crimson base route
      L.polyline(routeCoords, {
        color: "#DC2626",
        weight: 5,
        opacity: 0.9,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(group);

      // 3. Flowing directional white dash animation (HQ -> Hazard)
      L.polyline(routeCoords, {
        color: "#FFFFFF",
        weight: 3,
        opacity: 0.85,
        dashArray: "10 26",
        lineCap: "round",
        className: "civix-route-flow",
      }).addTo(group);

      for (const pt of routeCoords) {
        boundsPoints.push(pt);
      }

      // 4. Gliding Dispatch Tracker Dot moving smoothly along the exact road segments
      const segLengths: number[] = [];
      let totalLen = 0;
      for (let i = 0; i < routeCoords.length - 1; i++) {
        const dLat = routeCoords[i + 1][0] - routeCoords[i][0];
        const dLng = routeCoords[i + 1][1] - routeCoords[i][1];
        const len = Math.hypot(dLat, dLng);
        segLengths.push(len);
        totalLen += len;
      }

      if (totalLen > 0 && animationsEnabled) {
        const carSvg = `
          <div class="civix-car-rotator" style="width:34px;height:34px;display:flex;align-items:center;justify-content:center;transition:transform 80ms linear;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.45));">
            <svg width="26" height="34" viewBox="0 0 26 34" fill="none" xmlns="http://www.w3.org/2000/svg">
              <!-- Headlight beams -->
              <path d="M6 4 L3 0 L9 0 Z" fill="#FEF08A" opacity="0.85"/>
              <path d="M20 4 L17 0 L23 0 Z" fill="#FEF08A" opacity="0.85"/>
              <!-- Car body -->
              <rect x="4" y="3" width="18" height="28" rx="6" fill="#DC2626" stroke="#FFFFFF" stroke-width="2"/>
              <!-- Front windshield -->
              <path d="M7 11 C7 9.5 19 9.5 19 11 L18 15.5 L8 15.5 Z" fill="#0F172A"/>
              <!-- Rear window -->
              <rect x="8" y="23" width="10" height="4" rx="1.5" fill="#0F172A"/>
              <!-- Roof emergency lightbar (red & blue) -->
              <rect x="7" y="17.5" width="6" height="2.8" rx="1" fill="#EF4444"/>
              <rect x="13" y="17.5" width="6" height="2.8" rx="1" fill="#3B82F6"/>
              <rect x="12" y="17.2" width="2" height="3.4" rx="0.6" fill="#FFFFFF"/>
            </svg>
          </div>
        `;

        const runnerIcon = L.divIcon({
          className: "civix-route-runner",
          html: carSvg,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        });

        const runnerMarker = L.marker(routeCoords[0], {
          icon: runnerIcon,
          interactive: false,
          zIndexOffset: 600,
        }).addTo(group);

        const durationMs = 7500;
        let startTime: number | null = null;

        const animateRunner = (timestamp: number) => {
          if (startTime === null) startTime = timestamp;
          const progress = ((timestamp - startTime) % durationMs) / durationMs;
          const targetDist = progress * totalLen;

          let acc = 0;
          for (let i = 0; i < segLengths.length; i++) {
            const seg = segLengths[i];
            if (acc + seg >= targetDist || i === segLengths.length - 1) {
              const t =
                seg > 0 ? Math.min(1, Math.max(0, (targetDist - acc) / seg)) : 0;
              const dLat = routeCoords[i + 1][0] - routeCoords[i][0];
              const dLng = routeCoords[i + 1][1] - routeCoords[i][1];
              const lat = routeCoords[i][0] + dLat * t;
              const lng = routeCoords[i][1] + dLng * t;

              runnerMarker.setLatLng([lat, lng]);

              // Rotate car to face exact driving direction along the road
              const el = runnerMarker.getElement();
              const rotator = el?.querySelector(
                ".civix-car-rotator"
              ) as HTMLElement | null;
              if (rotator && (dLat !== 0 || dLng !== 0)) {
                const angleDeg = (Math.atan2(dLng, dLat) * 180) / Math.PI;
                rotator.style.transform = `rotate(${angleDeg}deg)`;
              }
              break;
            }
            acc += seg;
          }

          animFrameRef.current = requestAnimationFrame(animateRunner);
        };

        animFrameRef.current = requestAnimationFrame(animateRunner);
      }
    }

    // Report Markers with Category Icons + Status Colors (Green=Resolved, Yellow=In Progress/Assigned, Red=Submitted)
    for (const m of markers) {
      const bg = getMarkerStatusColor(m.status, m.isHighPriority);
      const size = m.isSelected ? 40 : 34;
      const pulseClass =
        m.isSelected && m.status !== "Resolved" ? "civix-hazard-pulse" : "";
      const ring = m.isSelected
        ? `0 0 0 6px ${bg}44, 0 4px 14px rgba(0,0,0,0.35)`
        : "0 3px 10px rgba(0,0,0,0.35)";
      const iconSvg = getCategoryIconSvg(m.category);

      const icon = L.divIcon({
        className: "civix-report-marker",
        html: `<div class="${pulseClass}" style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:3px solid #FFFFFF;box-shadow:${ring};cursor:pointer;">${iconSvg}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([m.lat, m.lng], { icon })
        .bindTooltip(
          `<strong>${m.category ?? "Infrastructure Issue"}</strong><br/><span style="font-size:11px;">${m.label}</span>`,
          { direction: "top", offset: [0, -16] }
        )
        .addTo(group);

      marker.on("click", () => {
        onSelectRef.current?.(m.id);
      });

      boundsPoints.push([m.lat, m.lng]);
    }

    // Picked Location Pin (Resident Upload Report Form)
    if (pickedCoords) {
      const pickIcon = L.divIcon({
        className: "civix-pick-marker",
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:#DC2626;border:3px solid #FFFFFF;box-shadow:0 0 0 7px rgba(220,38,38,0.28);"></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      L.marker([pickedCoords.lat, pickedCoords.lng], { icon: pickIcon })
        .bindTooltip("Selected Damage Location", {
          direction: "top",
          offset: [0, -14],
        })
        .addTo(group);

      boundsPoints.push([pickedCoords.lat, pickedCoords.lng]);
    }

    if (routeCoords && routeCoords.length >= 2) {
      map.fitBounds(L.latLngBounds(boundsPoints), {
        padding: [48, 48],
        maxZoom: 16,
      });
    } else if (pickedCoords) {
      map.setView([pickedCoords.lat, pickedCoords.lng], 15, { animate: true });
    } else if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), {
        padding: [56, 56],
        maxZoom: 15,
      });
    }
  }

  // 2. React to Light / Dark theme switches
  useEffect(() => {
    if (leafletRef.current && mapRef.current) {
      updateTiles(leafletRef.current, mapRef.current, theme);
    }
  }, [theme]);

  // 3. React to markers / route / pickedCoords / animationsEnabled updates
  useEffect(() => {
    if (leafletRef.current && mapRef.current && overlayGroupRef.current) {
      renderOverlays(
        leafletRef.current,
        mapRef.current,
        overlayGroupRef.current
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markers, routeCoords, pickedCoords, showCityHallHub, animationsEnabled]);

  return (
    <div
      ref={containerRef}
      className={`relative z-0 overflow-hidden ${className}`}
    />
  );
}
