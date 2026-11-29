"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Sparkles,
  Clock,
  Route,
  Building2,
  X,
  User,
  ExternalLink,
  Camera,
  Filter,
  Layers,
  Eye,
  RotateCcw,
} from "lucide-react";
import type { InfrastructureReport } from "@/lib/types";
import { ISSUE_CATEGORIES } from "@/lib/constants";
import { resolveReportCoords } from "@/lib/geo";
import { LeafletMapView, type MapReportMarker } from "./LeafletMapView";
import { PriorityBadge, StatusBadge } from "./StatusBadge";

interface RouteSummary {
  provider: string;
  distanceMeters: number;
  durationSeconds: number;
  geometry: Array<[number, number]>;
}

type MapStatusFilter =
  | "All"
  | "Submitted"
  | "In Progress"
  | "Resolved"
  | "Declined";

function getReportCategory(report: InfrastructureReport): string {
  return (
    report.verified_category ??
    report.suggested_category ??
    "Others"
  );
}

function matchesStatusFilter(
  status: InfrastructureReport["status"],
  filter: MapStatusFilter
): boolean {
  if (filter === "All") return true;
  if (filter === "Submitted") return status === "Submitted";
  if (filter === "In Progress") {
    return (
      status === "In Progress" ||
      status === "Assigned" ||
      status === "Under Review"
    );
  }
  if (filter === "Resolved") return status === "Resolved";
  if (filter === "Declined") return status === "Declined";
  return true;
}

export function CityMapPanel({
  reports,
  fullHeight = false,
}: {
  reports: InfrastructureReport[];
  fullHeight?: boolean;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<MapStatusFilter>("All");
  const [focusSingleId, setFocusSingleId] = useState<string>("ALL");
  const [showRoute, setShowRoute] = useState<boolean>(false);
  const [routeData, setRouteData] = useState<RouteSummary | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);

  // Count reports per category (respecting current status filter)
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: 0 };
    for (const cat of ISSUE_CATEGORIES) counts[cat] = 0;

    for (const report of reports) {
      if (!matchesStatusFilter(report.status, statusFilter)) continue;
      counts.All += 1;
      const cat = getReportCategory(report);
      counts[cat] = (counts[cat] ?? 0) + 1;
    }
    return counts;
  }, [reports, statusFilter]);

  // Reports filtered by category + status
  const matchingReports = useMemo(() => {
    return reports.filter((report) => {
      if (!matchesStatusFilter(report.status, statusFilter)) return false;
      if (categoryFilter !== "All" && getReportCategory(report) !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [reports, categoryFilter, statusFilter]);

  // Visible reports on the map (either all matching or just 1 isolated issue)
  const visibleReports = useMemo(() => {
    if (focusSingleId !== "ALL") {
      const single = matchingReports.find((r) => r.id === focusSingleId);
      return single ? [single] : [];
    }
    return matchingReports;
  }, [matchingReports, focusSingleId]);

  // Clear focusSingleId if current filter hides that report
  useEffect(() => {
    if (
      focusSingleId !== "ALL" &&
      !matchingReports.some((r) => r.id === focusSingleId)
    ) {
      setFocusSingleId("ALL");
    }
  }, [focusSingleId, matchingReports]);

  // Clear selectedId if current filter hides the active previewed report
  useEffect(() => {
    if (selectedId && !visibleReports.some((r) => r.id === selectedId)) {
      setSelectedId(null);
      setShowRoute(false);
    }
  }, [selectedId, visibleReports]);

  const activeIndex = selectedId
    ? reports.findIndex((r) => r.id === selectedId)
    : -1;
  const activeReport = activeIndex >= 0 ? reports[activeIndex] : null;

  // Compute map markers with subtle spiderfy ring offset when pins share nearly identical coordinates
  const markers: MapReportMarker[] = useMemo(() => {
    const rawItems = visibleReports.map((report) => {
      const origIdx = reports.findIndex((r) => r.id === report.id);
      const coords = resolveReportCoords(report, Math.max(0, origIdx));
      return { report, coords };
    });

    // Group pins within ~45 meters (~0.0004 deg) so they fan out cleanly instead of stacking invisibly
    const clusterKey = (lat: number, lng: number) =>
      `${Math.round(lat * 2500)}_${Math.round(lng * 2500)}`;
    const clusters = new Map<string, number[]>();
    rawItems.forEach((item, idx) => {
      const key = clusterKey(item.coords.lat, item.coords.lng);
      const list = clusters.get(key) ?? [];
      list.push(idx);
      clusters.set(key, list);
    });

    return rawItems.map(({ report, coords }, idx) => {
      const key = clusterKey(coords.lat, coords.lng);
      const group = clusters.get(key) ?? [idx];
      let plotLat = coords.lat;
      let plotLng = coords.lng;

      if (group.length > 1) {
        const posInGroup = group.indexOf(idx);
        const angle = (2 * Math.PI * posInGroup) / group.length;
        const radius = 0.00065; // Subtle visual ring so every pin is clickable
        plotLat = coords.lat + Math.sin(angle) * radius;
        plotLng = coords.lng + Math.cos(angle) * radius;
      }

      const priority = report.verified_priority ?? report.suggested_priority;
      return {
        id: report.id,
        lat: plotLat,
        lng: plotLng,
        label: `${report.location} (${report.status})`,
        category: getReportCategory(report),
        status: report.status,
        isHighPriority: priority === "High",
        isSelected: report.id === activeReport?.id,
      };
    });
  }, [visibleReports, reports, activeReport?.id]);

  const activeCoords = useMemo(
    () =>
      activeReport && activeIndex >= 0
        ? resolveReportCoords(activeReport, activeIndex)
        : null,
    [activeReport, activeIndex]
  );

  useEffect(() => {
    if (!showRoute || !activeCoords) {
      setRouteData(null);
      return;
    }

    let cancelled = false;
    setLoadingRoute(true);

    fetch(
      `/api/route?destLat=${activeCoords.lat}&destLng=${activeCoords.lng}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: RouteSummary | null) => {
        if (!cancelled) setRouteData(data);
      })
      .finally(() => {
        if (!cancelled) setLoadingRoute(false);
      });

    return () => {
      cancelled = true;
    };
  }, [showRoute, activeCoords]);

  const hasActiveFilter =
    categoryFilter !== "All" ||
    statusFilter !== "All" ||
    focusSingleId !== "ALL";

  function handleResetFilters() {
    setCategoryFilter("All");
    setStatusFilter("All");
    setFocusSingleId("ALL");
    setSelectedId(null);
    setShowRoute(false);
  }

  function handleSelectSingleFocus(value: string) {
    setFocusSingleId(value);
    if (value === "ALL") {
      setShowRoute(false);
    } else {
      setSelectedId(value);
      setShowRoute(false);
    }
  }

  const latestAssignment =
    activeReport?.assignments?.[activeReport.assignments.length - 1];

  return (
    <div className="overflow-hidden rounded-[26px] border border-theme bg-card shadow-sm flex flex-col">
      {/* Top Map Toolbar + Status Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-theme px-5 py-4">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-primary flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#1D4ED8]" />
            Panabo City Dispatch Map
          </h2>
          <p className="text-xs text-muted">
            Main Hub: <strong>Panabo City Hall</strong> · Showing{" "}
            <strong className="text-primary">{visibleReports.length}</strong> of{" "}
            {reports.length} reported{" "}
            {reports.length === 1 ? "issue" : "issues"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-3 rounded-full border border-theme bg-card-alt px-3.5 py-1.5 text-[11px] font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1D4ED8]" />
              HQ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
              Submitted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#EAB308]" />
              In Progress
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
              Resolved
            </span>
          </div>
        </div>
      </div>

      {/* Issue Category, Status & Single-Pin Focus Filter Bar */}
      <div className="border-b border-theme bg-card-alt/60 px-5 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-bold text-muted">
              <Layers className="h-3.5 w-3.5 text-[#DC2626]" />
              Issue:
            </span>
            {["All", ...ISSUE_CATEGORIES].map((cat) => {
              const active = categoryFilter === cat;
              const count = categoryCounts[cat] ?? 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setFocusSingleId("ALL");
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold border transition ${
                    active
                      ? "bg-[#DC2626] text-white border-[#DC2626] shadow-sm"
                      : "bg-card text-muted border-theme hover:border-[#DC2626]/50 hover:text-primary"
                  }`}
                >
                  <span>{cat === "All" ? "All Issues" : cat}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-card-alt text-primary"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Dropdown Controls: Status + Single Issue Isolation */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Status Filter */}
            <div className="relative flex items-center w-full sm:w-auto">
              <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as MapStatusFilter);
                  setFocusSingleId("ALL");
                }}
                aria-label="Filter map pins by status"
                className="w-full sm:w-auto rounded-xl border border-theme bg-card pl-8 pr-3 py-1.5 text-xs font-bold text-primary focus:border-[#DC2626] focus:outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="Submitted">Submitted (Red)</option>
                <option value="In Progress">In Progress / Assigned (Yellow)</option>
                <option value="Resolved">Resolved (Green)</option>
                <option value="Declined">Declined</option>
              </select>
            </div>

            {/* Single-Issue Focus Selector (view one at a time vs all at once) */}
            <div className="relative flex items-center w-full sm:w-auto">
              <Eye className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#DC2626]" />
              <select
                value={focusSingleId}
                onChange={(e) => handleSelectSingleFocus(e.target.value)}
                aria-label="Display all matching pins or isolate a single issue"
                className="w-full sm:w-auto sm:max-w-[230px] rounded-xl border border-theme bg-card pl-8 pr-3 py-1.5 text-xs font-bold text-primary focus:border-[#DC2626] focus:outline-none"
              >
                <option value="ALL">
                  Show All Matching ({matchingReports.length})
                </option>
                {matchingReports.map((r, i) => (
                  <option key={r.id} value={r.id}>
                    #{i + 1} · {getReportCategory(r)} — {r.status}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Real Interactive Panabo City Map + Side Preview Drawer Modal */}
      <div className="relative flex flex-col lg:flex-row">
        <div className="flex-1 min-w-0 relative">
          <LeafletMapView
            markers={markers}
            onSelectMarker={(id) => {
              setSelectedId(id);
              setShowRoute(false);
            }}
            routeCoords={showRoute ? routeData?.geometry : undefined}
            showCityHallHub
            className={
              fullHeight
                ? "h-[calc(100vh-19rem)] min-h-[500px] w-full"
                : "h-[520px] lg:h-[580px] w-full"
            }
          />

          {/* Floating Empty Filter Notice when no markers match */}
          {visibleReports.length === 0 && (
            <div className="pointer-events-auto absolute left-1/2 top-5 z-10 -translate-x-1/2 rounded-2xl border border-theme bg-card/95 px-4 py-2.5 shadow-lg backdrop-blur-md flex items-center gap-3 text-xs">
              <span className="font-bold text-primary">
                No issues match this map filter.
              </span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-lg bg-[#DC2626] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#B91C1C] transition"
              >
                Show All
              </button>
            </div>
          )}
        </div>

        {/* Slide-In Side Preview Modal when a Pin is Clicked */}
        {activeReport && (
          <aside className="civix-slide-in-right w-full lg:w-[390px] shrink-0 border-t lg:border-t-0 lg:border-l border-theme bg-card p-5 overflow-y-auto max-h-[600px] lg:max-h-[calc(100vh-19rem)] space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-theme pb-3.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#DC2626]">
                  Issue Preview
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={activeReport.status} />
                  <PriorityBadge
                    priority={
                      activeReport.verified_priority ??
                      activeReport.suggested_priority
                    }
                    isSuggested={!activeReport.verified_priority}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setShowRoute(false);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-theme bg-card-alt text-muted hover:text-[#DC2626] transition"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Damage Photo + After Proof */}
            {activeReport.image_url ? (
              <div className="overflow-hidden rounded-2xl border border-theme bg-card-alt">
                <div className="px-3 py-1 text-[10px] font-bold uppercase text-muted border-b border-theme flex items-center gap-1">
                  <Camera className="h-3 w-3 text-[#DC2626]" />
                  Reported Damage Photo
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeReport.image_url}
                  alt={activeReport.location}
                  className="h-44 w-full object-cover"
                />
              </div>
            ) : null}

            {latestAssignment?.completion_image_url && (
              <div className="overflow-hidden rounded-2xl border border-emerald-500/40 bg-emerald-500/5">
                <div className="px-3 py-1 text-[10px] font-bold uppercase text-emerald-600 border-b border-emerald-500/30">
                  After Repair · Proof of Completion
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={latestAssignment.completion_image_url}
                  alt="Proof of completion"
                  className="h-40 w-full object-cover"
                />
              </div>
            )}

            {/* Location & Description */}
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                <h3 className="text-sm font-extrabold text-primary">
                  {activeReport.location}
                </h3>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                {activeReport.description}
              </p>
            </div>

            {/* Metadata & AI Classification */}
            <div className="rounded-2xl border border-theme bg-card-alt p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#A88BFF]" />
                  Category
                </span>
                <strong className="text-primary">
                  {activeReport.verified_category ??
                    activeReport.suggested_category ??
                    "Pending"}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-[#DC2626]" />
                  Reported by
                </span>
                <strong className="text-primary">
                  {activeReport.reporter?.name ?? "Resident"}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-amber-500" />
                  Submitted
                </span>
                <span className="text-primary font-medium">
                  {new Date(activeReport.created_at).toLocaleDateString(
                    "en-PH",
                    { month: "short", day: "numeric", year: "numeric" }
                  )}
                </span>
              </div>
              {activeCoords && (
                <div className="flex items-center justify-between">
                  <span className="text-muted">Coordinates</span>
                  <span className="font-mono text-[10px] text-muted">
                    {activeCoords.lat.toFixed(5)}, {activeCoords.lng.toFixed(5)}
                  </span>
                </div>
              )}
            </div>

            {/* Route Summary if Active */}
            {showRoute && routeData && (
              <div className="rounded-2xl border border-[#DC2626]/30 bg-[#DC2626]/10 p-3 text-xs flex items-center justify-between">
                <span className="font-bold text-[#DC2626]">
                  From Panabo City Hall
                </span>
                <span className="font-extrabold text-primary">
                  {(routeData.distanceMeters / 1000).toFixed(2)} km ·{" "}
                  {Math.max(1, Math.round(routeData.durationSeconds / 60))} min
                </span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowRoute((v) => !v)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                  showRoute
                    ? "bg-[#1D4ED8] text-white"
                    : "border border-theme bg-card-alt text-primary hover:border-[#DC2626]"
                }`}
              >
                <Route className="h-3.5 w-3.5" />
                {loadingRoute
                  ? "Routing..."
                  : showRoute
                    ? "Hide Route"
                    : "Show Route"}
              </button>
              <Link
                href={`/reports/${activeReport.id}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#B91C1C] transition"
              >
                Full Report
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
