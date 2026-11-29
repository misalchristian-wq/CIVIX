"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Navigation,
  Clock,
  Wrench,
  CheckCircle2,
  AlertCircle,
  Route,
  CornerUpRight,
  Building2,
  Camera,
  Upload,
  X,
  Lightbulb,
  Droplets,
  Construction,
  Lock,
  ExternalLink,
} from "lucide-react";
import type { MaintenanceAssignment } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { PANABO_CITY_HALL, resolveReportCoords } from "@/lib/geo";
import { PriorityBadge, StatusBadge } from "./StatusBadge";
import { LeafletMapView, type MapReportMarker } from "./LeafletMapView";
import { BeforeAfterSlider } from "./BeforeAfterSlider";

interface LiveRouteData {
  provider: "mapbox" | "osrm" | "straight-line";
  distanceMeters: number;
  durationSeconds: number;
  geometry: Array<[number, number]>;
  steps: Array<{ instruction: string; distanceMeters: number }>;
}

function getCategoryMeta(category?: string | null) {
  switch (category) {
    case "Road and Sidewalk":
      return {
        label: "Road and Sidewalk",
        Icon: Construction,
        badgeClass:
          "bg-[#9AD4FF]/35 border-[#38BDF8]/40 text-[#0369A1] dark:text-[#9AD4FF]",
        iconBg: "bg-[#0284C7] text-white",
      };
    case "Street Lighting":
      return {
        label: "Street Lighting",
        Icon: Lightbulb,
        badgeClass:
          "bg-[#F8EA78]/45 border-[#EAB308]/40 text-[#92400E] dark:text-[#FDE047]",
        iconBg: "bg-[#D97706] text-white",
      };
    case "Drainage":
      return {
        label: "Drainage",
        Icon: Droplets,
        badgeClass:
          "bg-[#9BF5EE]/45 border-[#14B8A6]/40 text-[#0F766E] dark:text-[#5EEAD4]",
        iconBg: "bg-[#0D9488] text-white",
      };
    case "Public Facilities":
      return {
        label: "Public Facilities",
        Icon: Building2,
        badgeClass:
          "bg-[#9BF4B8]/40 border-[#10B981]/40 text-[#047857] dark:text-[#6EE7B7]",
        iconBg: "bg-[#059669] text-white",
      };
    default:
      return {
        label: category || "General Maintenance",
        Icon: Wrench,
        badgeClass:
          "bg-[#DC2626]/10 border-[#DC2626]/30 text-[#B91C1C] dark:text-[#FCA5A5]",
        iconBg: "bg-[#DC2626] text-white",
      };
  }
}

export function MaintenanceRouteBoard({
  assignments,
  initialSelectedId,
}: {
  assignments: MaintenanceAssignment[];
  initialSelectedId?: string;
}) {
  const router = useRouter();
  const proofUploadRef = useRef<HTMLInputElement>(null);
  const proofCameraRef = useRef<HTMLInputElement>(null);

  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId || assignments[0]?.id || ""
  );
  const [notesById, setNotesById] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      assignments.map((a) => [a.id, a.completion_notes ?? ""])
    )
  );
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [savedProofById, setSavedProofById] = useState<Record<string, string>>(
    () =>
      Object.fromEntries(
        assignments
          .filter((a) => a.completion_image_url)
          .map((a) => [a.id, a.completion_image_url!])
      )
  );
  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, "In Progress" | "Resolved">
  >({});
  const [routeData, setRouteData] = useState<LiveRouteData | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedIdx = Math.max(
    0,
    assignments.findIndex((a) => a.id === selectedId)
  );
  const activeAssignment = assignments[selectedIdx] ?? assignments[0] ?? null;
  const activeReport = activeAssignment?.report ?? null;

  const activeCoords = useMemo(
    () =>
      activeReport ? resolveReportCoords(activeReport, selectedIdx) : null,
    [activeReport, selectedIdx]
  );

  // Fetch real shortest-path driving route from Panabo City Hall -> Selected Report
  useEffect(() => {
    if (!activeCoords) {
      setRouteData(null);
      return;
    }

    let cancelled = false;
    setLoadingRoute(true);

    fetch(
      `/api/route?destLat=${activeCoords.lat}&destLng=${activeCoords.lng}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LiveRouteData | null) => {
        if (!cancelled) setRouteData(data);
      })
      .finally(() => {
        if (!cancelled) setLoadingRoute(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeCoords]);

  const mapMarkers: MapReportMarker[] = useMemo(() => {
    if (!activeReport || !activeCoords) return [];
    const priority =
      activeReport.verified_priority ?? activeReport.suggested_priority;
    const effectiveStatus =
      (activeAssignment && statusOverrides[activeAssignment.id]) ??
      activeReport.status;
    return [
      {
        id: activeReport.id,
        lat: activeCoords.lat,
        lng: activeCoords.lng,
        label: activeReport.location,
        category:
          activeReport.verified_category ??
          activeReport.suggested_category ??
          "General Maintenance",
        status: effectiveStatus,
        isHighPriority: priority === "High",
        isSelected: true,
      },
    ];
  }, [activeReport, activeCoords, activeAssignment, statusOverrides]);

  function handleProofSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid proof image (JPG, PNG, or WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Proof image must be 5 MB or smaller.");
      return;
    }
    setError(null);
    setProofFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setProofPreview(typeof reader.result === "string" ? reader.result : null);
    };
    reader.readAsDataURL(file);
  }

  function clearProofFile() {
    setProofFile(null);
    setProofPreview(null);
    if (proofUploadRef.current) proofUploadRef.current.value = "";
    if (proofCameraRef.current) proofCameraRef.current.value = "";
  }

  async function handleUpdateStatus(nextStatus: "In Progress" | "Resolved") {
    if (!activeAssignment) return;
    setBusy(true);
    setError(null);
    setFeedback(null);

    try {
      let uploadedProofUrl: string | undefined =
        savedProofById[activeAssignment.id];

      if (proofFile) {
        const supabase = createClient();
        const ext = proofFile.name.split(".").pop() || "jpg";
        const path = `proofs/${activeAssignment.id}-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("report-images")
          .upload(path, proofFile, { upsert: false });

        if (uploadError) {
          setError(`Proof photo upload failed: ${uploadError.message}`);
          return;
        }

        const { data: urlData } = supabase.storage
          .from("report-images")
          .getPublicUrl(path);
        uploadedProofUrl = urlData.publicUrl;
      }

      const res = await fetch(
        `/api/assignments/${activeAssignment.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: nextStatus,
            completion_notes:
              notesById[activeAssignment.id]?.trim() || undefined,
            completion_image_url: uploadedProofUrl,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update task status.");
        return;
      }

      if (uploadedProofUrl) {
        setSavedProofById((prev) => ({
          ...prev,
          [activeAssignment.id]: uploadedProofUrl!,
        }));
      }
      clearProofFile();
      router.refresh();
      setStatusOverrides((prev) => ({
        ...prev,
        [activeAssignment.id]: nextStatus,
      }));
      setFeedback(
        nextStatus === "Resolved"
          ? "Task marked as Resolved with completion proof published to the transparency feed!"
          : "Task marked as In Progress."
      );
    } finally {
      setBusy(false);
    }
  }

  if (assignments.length === 0) {
    return (
      <div className="rounded-[24px] border border-dashed border-theme bg-card p-12 text-center">
        <p className="text-sm font-bold text-primary">
          No maintenance tasks assigned yet
        </p>
        <p className="mt-1 text-xs text-muted">
          When a City Administrator accepts and dispatches a report to you, it
          will appear here with its live route from Panabo City Hall.
        </p>
      </div>
    );
  }

  const distanceKm = routeData
    ? `${(routeData.distanceMeters / 1000).toFixed(2)} km`
    : "—";
  const etaMins = routeData
    ? `${Math.max(1, Math.round(routeData.durationSeconds / 60))} mins`
    : "—";
  const activeStatus =
    (activeAssignment && statusOverrides[activeAssignment.id]) ??
    activeReport?.status;
  const isActiveResolved = activeStatus === "Resolved";

  return (
    <div className="grid gap-6 xl:grid-cols-12 items-start">
      {/* Left: Tappable Assigned Reports List */}
      <div className="xl:col-span-4 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-muted px-1">
          Tap a report to generate shortest route from Panabo City Hall
        </p>

        {assignments.map((assignment) => {
          const report = assignment.report;
          if (!report) return null;
          const isSelected = assignment.id === activeAssignment?.id;
          const displayStatus = statusOverrides[assignment.id] ?? report.status;
          const issueCategory =
            report.verified_category ?? report.suggested_category;
          const catMeta = getCategoryMeta(issueCategory);
          const CategoryIcon = catMeta.Icon;

          return (
            <button
              key={assignment.id}
              type="button"
              onClick={() => {
                setSelectedId(assignment.id);
                clearProofFile();
                setFeedback(null);
                setError(null);
              }}
              className={`w-full text-left rounded-[22px] border p-4 transition-all ${
                isSelected
                  ? "border-[#DC2626] bg-card shadow-md ring-1 ring-[#DC2626]/30"
                  : "border-theme bg-card hover:border-[#DC2626]/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={displayStatus} />
                  <PriorityBadge priority={report.verified_priority} />
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#DC2626]">
                  <Navigation className="h-3.5 w-3.5" />
                  Route
                </span>
              </div>

              {/* Issue Category Icon & Clear Label */}
              <div
                className={`mt-3 inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 ${catMeta.badgeClass}`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${catMeta.iconBg}`}
                >
                  <CategoryIcon className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-extrabold tracking-tight">
                  {catMeta.label}
                </span>
              </div>

              <div className="mt-2.5 flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                <p className="text-sm font-bold text-primary">
                  {report.location}
                </p>
              </div>
              <p className="mt-1.5 text-xs text-muted line-clamp-2">
                {report.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Right: Real Panabo City Hall -> Reported Hazard Shortest Route Map */}
      {activeAssignment && activeReport && (
        <div className="xl:col-span-8 space-y-5">
          <div className="overflow-hidden rounded-[26px] border border-theme bg-card shadow-sm">
            {/* Route Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-theme px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DC2626] text-white">
                  <Route className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-primary">
                    Shortest Route from Panabo City Hall
                  </h2>
                  <p className="text-[11px] text-muted flex items-center gap-1">
                    <Building2 className="h-3 w-3 text-[#1D4ED8]" />
                    Origin: {PANABO_CITY_HALL.address} ·{" "}
                    {routeData?.provider === "mapbox"
                      ? "Mapbox Directions"
                      : routeData?.provider === "osrm"
                        ? "Live Road Routing"
                        : loadingRoute
                          ? "Calculating..."
                          : "Direct Route"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#9AD4FF] px-3 py-1 text-xs font-extrabold text-[#111216]">
                  {loadingRoute ? "..." : distanceKm}
                </span>
                <span className="rounded-full bg-[#9BF4B8] px-3 py-1 text-xs font-extrabold text-[#111216] inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {loadingRoute ? "..." : etaMins}
                </span>
              </div>
            </div>

            {/* Real Interactive Map + Road Route Polyline */}
            <LeafletMapView
              markers={mapMarkers}
              routeCoords={routeData?.geometry}
              showCityHallHub
              className="h-[440px] sm:h-[520px] w-full"
            />

            {/* Turn-by-Turn Shortest Path Steps */}
            <div className="border-t border-theme bg-card p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted">
                  Turn-by-Turn Directions (Panabo City Hall → Destination)
                </p>
                {activeCoords?.isApproximate && (
                  <span className="text-[10px] text-amber-600 font-semibold">
                    Approximate pin (no GPS attached)
                  </span>
                )}
              </div>

              {loadingRoute ? (
                <p className="text-xs text-muted">
                  Calculating shortest road route...
                </p>
              ) : routeData && routeData.steps.length > 0 ? (
                <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                  {routeData.steps.map((step, i) => (
                    <div
                      key={`${step.instruction}-${i}`}
                      className="flex items-start justify-between gap-3 text-xs text-muted"
                    >
                      <span className="flex items-start gap-2">
                        <CornerUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                        <span>
                          <strong className="text-primary">{i + 1}.</strong>{" "}
                          {step.instruction}
                        </span>
                      </span>
                      {step.distanceMeters > 0 && (
                        <span className="shrink-0 text-[11px] font-mono text-muted">
                          {step.distanceMeters >= 1000
                            ? `${(step.distanceMeters / 1000).toFixed(1)} km`
                            : `${step.distanceMeters} m`}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted">
                  Select an assigned report to generate route steps.
                </p>
              )}
            </div>
          </div>

          {/* Field Status, Photo Evidence & Proof of Completion Upload */}
          <div className="rounded-[26px] border border-theme bg-card p-6 shadow-sm space-y-5">
            {/* Before & After Photos (Interactive Slider when both exist) */}
            {activeReport.image_url && savedProofById[activeAssignment.id] ? (
              <div className="overflow-hidden rounded-2xl border border-theme">
                <BeforeAfterSlider
                  beforeUrl={activeReport.image_url}
                  afterUrl={savedProofById[activeAssignment.id]}
                  location={activeReport.location}
                />
              </div>
            ) : (activeReport.image_url || savedProofById[activeAssignment.id]) && (
              <div className="grid gap-3 sm:grid-cols-2">
                {activeReport.image_url && (
                  <div className="overflow-hidden rounded-2xl border border-theme bg-card-alt">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted border-b border-theme">
                      Before · Reported Damage
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeReport.image_url}
                      alt={`Damage photo at ${activeReport.location}`}
                      className="h-48 w-full object-cover"
                    />
                  </div>
                )}
                {savedProofById[activeAssignment.id] && (
                  <div className="overflow-hidden rounded-2xl border border-emerald-500/40 bg-emerald-500/5">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 border-b border-emerald-500/30">
                      After · Proof of Completion
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={savedProofById[activeAssignment.id]}
                      alt="Maintenance completion proof"
                      className="h-48 w-full object-cover"
                    />
                  </div>
                )}
              </div>
            )}

            {isActiveResolved ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                      <Lock className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                        Task Resolved &amp; Locked
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        This completed repair and its proof photo are permanently
                        logged for citizen transparency and can no longer be
                        edited.
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/feed#post-${activeReport.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition shrink-0"
                  >
                    View on Completed Feed
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {notesById[activeAssignment.id]?.trim() && (
                  <div className="rounded-2xl border border-theme bg-card-alt p-4 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                      Recorded Completion Notes
                    </p>
                    <p className="text-sm text-primary leading-relaxed">
                      {notesById[activeAssignment.id]}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <>
                <h3 className="text-sm font-bold text-primary">
                  Update Maintenance Progress
                </h3>

                {error && (
                  <div className="flex items-center gap-2 rounded-2xl border border-[#DC2626]/40 bg-[#DC2626]/10 p-3 text-xs text-[#DC2626]">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                {feedback && (
                  <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-600">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{feedback}</span>
                  </div>
                )}

                <textarea
                  rows={3}
                  value={notesById[activeAssignment.id] ?? ""}
                  onChange={(e) =>
                    setNotesById((prev) => ({
                      ...prev,
                      [activeAssignment.id]: e.target.value,
                    }))
                  }
                  placeholder="Record field inspection findings, materials used, or completion notes..."
                  className="w-full rounded-2xl border border-theme bg-input px-4 py-3 text-sm text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
                />

                {/* Attach Proof of Completion Photo (Transparency) */}
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted flex items-center gap-1.5 mb-2">
                    <Camera className="h-3.5 w-3.5 text-emerald-600" />
                    Attach Proof of Completion Photo (For Transparency &amp; Public
                    Feed)
                  </p>

                  <input
                    ref={proofUploadRef}
                    type="file"
                    accept="image/*"
                    onChange={handleProofSelect}
                    className="hidden"
                  />
                  <input
                    ref={proofCameraRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleProofSelect}
                    className="hidden"
                  />

                  {proofPreview ? (
                    <div className="relative overflow-hidden rounded-2xl border border-emerald-500/40 bg-card-alt">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={proofPreview}
                        alt="Completion proof preview"
                        className="h-48 w-full object-cover"
                      />
                      <div className="flex items-center justify-between px-3.5 py-2 text-xs bg-card">
                        <span className="font-semibold text-emerald-600">
                          Ready to attach on Mark Resolved
                        </span>
                        <button
                          type="button"
                          onClick={clearProofFile}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#DC2626]/10 px-2.5 py-1 text-[11px] font-bold text-[#DC2626]"
                        >
                          <X className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-dashed border-theme bg-card-alt p-4">
                      <button
                        type="button"
                        onClick={() => proofCameraRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        Capture After-Repair Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => proofUploadRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-theme bg-card px-3.5 py-2 text-xs font-bold text-primary hover:border-emerald-500 transition"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Upload Proof Photo
                      </button>
                      <span className="text-[11px] text-muted">
                        Shown to residents &amp; on the public Completed Work feed.
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleUpdateStatus("In Progress")}
                    className="inline-flex items-center gap-2 rounded-2xl border border-theme bg-card-alt px-5 py-2.5 text-xs font-bold text-primary hover:border-[#DC2626] transition disabled:opacity-50"
                  >
                    <Wrench className="h-4 w-4 text-[#DC2626]" />
                    Mark In Progress
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleUpdateStatus("Resolved")}
                    className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {busy ? "Uploading & Saving..." : "Mark Resolved"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
