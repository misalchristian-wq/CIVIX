"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  MapPin,
  UserCheck,
  Bell,
  ExternalLink,
  User,
  Camera,
  Maximize2,
  X,
  RefreshCw,
} from "lucide-react";
import type { InfrastructureReport, Profile } from "@/lib/types";
import {
  ISSUE_CATEGORIES,
  PRIORITY_LEVELS,
  type IssueCategory,
  type PriorityLevel,
} from "@/lib/constants";
import { PriorityBadge, StatusBadge } from "./StatusBadge";

interface DecisionRecord {
  decision: "accepted" | "declined";
  reason: string;
  teamLeaderName?: string;
}

export function AdminReportReviewList({
  reports,
  teamLeaders,
}: {
  reports: InfrastructureReport[];
  teamLeaders: Profile[];
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string>(reports[0]?.id ?? "");
  const [decisions, setDecisions] = useState<Record<string, DecisionRecord>>(
    {}
  );

  // Review form state for the active report
  const activeReport =
    reports.find((r) => r.id === selectedId) ?? reports[0] ?? null;

  const [category, setCategory] = useState<IssueCategory>(
    activeReport?.verified_category ??
      activeReport?.suggested_category ??
      "Road and Sidewalk"
  );
  const [priority, setPriority] = useState<PriorityLevel>(
    activeReport?.verified_priority ??
      activeReport?.suggested_priority ??
      "High"
  );
  const [assignedTeamId, setAssignedTeamId] = useState<string>(
    teamLeaders[0]?.user_id ?? ""
  );
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [retryingAi, setRetryingAi] = useState(false);
  const [aiOverrides, setAiOverrides] = useState<
    Record<
      string,
      {
        suggested_category: IssueCategory | null;
        suggested_priority: PriorityLevel | null;
        ai_reason: string | null;
        ai_status: InfrastructureReport["ai_status"];
      }
    >
  >({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  async function handleRetryAi() {
    if (!activeReport || retryingAi) return;
    setRetryingAi(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/reports/${activeReport.id}/reclassify`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error ?? "Failed to retry AI classification.");
        return;
      }
      if (!data.ok || !data.report) {
        setFeedback(
          data.error ?? "AI is still busy. You can classify manually below."
        );
        return;
      }

      const updated = data.report as {
        suggested_category: IssueCategory | null;
        suggested_priority: PriorityLevel | null;
        ai_reason: string | null;
        ai_status: InfrastructureReport["ai_status"];
      };

      setAiOverrides((prev) => ({
        ...prev,
        [activeReport.id]: updated,
      }));
      if (updated.suggested_category) setCategory(updated.suggested_category);
      if (updated.suggested_priority) setPriority(updated.suggested_priority);
      router.refresh();
    } finally {
      setRetryingAi(false);
    }
  }

  function selectReport(report: InfrastructureReport) {
    setSelectedId(report.id);
    setCategory(
      report.verified_category ??
        report.suggested_category ??
        "General Maintenance"
    );
    setPriority(
      report.verified_priority ?? report.suggested_priority ?? "Medium"
    );
    setReason("");
    setFeedback(null);
  }

  async function handleDecision(type: "accepted" | "declined") {
    if (!activeReport) return;
    if (!reason.trim()) {
      setFeedback(
        type === "declined"
          ? "Please provide a reason explaining why this report is declined."
          : "Please provide a short verification/dispatch note."
      );
      return;
    }

    const chosenLeader = teamLeaders.find(
      (t) => t.user_id === assignedTeamId
    );

    setBusy(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/reports/${activeReport.id}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          type === "accepted"
            ? {
                decision: "accepted",
                verified_category: category,
                verified_priority: priority,
                assigned_to: assignedTeamId || undefined,
                notes: reason.trim(),
              }
            : {
                decision: "declined",
                notes: reason.trim(),
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error ?? "Failed to save decision.");
        return;
      }
      router.refresh();

      setDecisions((prev) => ({
        ...prev,
        [activeReport.id]: {
          decision: type,
          reason: reason.trim(),
          teamLeaderName:
            type === "accepted" ? chosenLeader?.name : undefined,
        },
      }));

      setFeedback(
        type === "accepted"
          ? `Report accepted & dispatched! Notification sent to ${
              chosenLeader?.name ?? "Maintenance Team Leader"
            }'s Maintenance Dashboard.`
          : `Report declined with recorded reason: "${reason.trim()}"`
      );
      setReason("");
    } finally {
      setBusy(false);
    }
  }

  if (reports.length === 0) {
    return (
      <div className="rounded-[24px] border border-dashed border-theme bg-card p-12 text-center">
        <p className="text-sm font-bold text-primary">
          No citizen infrastructure reports yet
        </p>
        <p className="mt-1 text-xs text-muted">
          Once residents submit reports, they will appear here for verification
          and dispatch.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-12 items-start">
      {/* Left Queue List */}
      <div className="xl:col-span-5 space-y-3">
        {reports.map((report) => {
          const isSelected = report.id === activeReport?.id;
          const localDecision = decisions[report.id];

          return (
            <button
              key={report.id}
              type="button"
              onClick={() => selectReport(report)}
              className={`w-full text-left rounded-[22px] border p-4 transition-all ${
                isSelected
                  ? "border-[#DC2626] bg-card shadow-md ring-1 ring-[#DC2626]/30"
                  : "border-theme bg-card hover:border-[#DC2626]/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={report.status} />
                  <PriorityBadge
                    priority={
                      report.verified_priority ?? report.suggested_priority
                    }
                    isSuggested={!report.verified_priority}
                  />
                </div>
                {localDecision && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      localDecision.decision === "accepted"
                        ? "bg-emerald-500/15 text-emerald-600"
                        : "bg-red-500/15 text-[#DC2626]"
                    }`}
                  >
                    {localDecision.decision}
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                <p className="text-sm font-bold text-primary line-clamp-1">
                  {report.location}
                </p>
              </div>
              <p className="mt-1.5 text-xs text-muted line-clamp-2">
                {report.description}
              </p>
              <p className="mt-2.5 text-[11px] text-muted flex items-center gap-1.5">
                <User className="h-3 w-3" />
                {report.reporter?.name ?? "Citizen Resident"}
              </p>
            </button>
          );
        })}
      </div>

      {/* Right Inspection & Accept/Decline Decision Panel */}
      {activeReport && (
        <div className="xl:col-span-7 rounded-[26px] border border-theme bg-card p-6 sm:p-7 shadow-sm space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-theme pb-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#DC2626]">
                Citizen Report Review
              </span>
              <h2 className="mt-1 text-xl font-extrabold text-primary">
                {activeReport.location}
              </h2>
              <p className="mt-1 text-xs text-muted">
                Submitted by{" "}
                <strong className="text-primary">
                  {activeReport.reporter?.name ?? "Resident"}
                </strong>{" "}
                · {new Date(activeReport.created_at).toLocaleString("en-PH")}
              </p>
            </div>
            <Link
              href={`/reports/${activeReport.id}`}
              className="inline-flex items-center gap-1 rounded-xl border border-theme bg-card-alt px-3 py-1.5 text-xs font-bold text-primary hover:border-[#DC2626]"
            >
              Full Timeline
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Uploaded / Captured Damage Photo Evidence */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted flex items-center gap-1.5 mb-2">
              <Camera className="h-3.5 w-3.5 text-[#DC2626]" />
              Uploaded / Captured Damage Evidence
            </p>
            {activeReport.image_url ? (
              <div className="group relative overflow-hidden rounded-2xl border border-theme bg-card-alt">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeReport.image_url}
                  alt={`Reported damage at ${activeReport.location}`}
                  className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-xl bg-black/70 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm hover:bg-[#DC2626] transition"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  View Full Image
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-theme bg-card-alt p-6 text-center text-xs text-muted">
                No damage photo attached to this report.
              </div>
            )}
          </div>

          {/* Fullscreen Lightbox Modal */}
          {lightboxOpen && activeReport.image_url && (
            <div
              onClick={() => setLightboxOpen(false)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative max-w-4xl w-full overflow-hidden rounded-3xl border border-white/15 bg-[#121318] shadow-2xl"
              >
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white hover:bg-[#DC2626] transition"
                  aria-label="Close image preview"
                >
                  <X className="h-5 w-5" />
                </button>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeReport.image_url}
                  alt={`Full damage photo at ${activeReport.location}`}
                  className="max-h-[82vh] w-full object-contain"
                />
              </div>
            </div>
          )}

          {/* Citizen Description */}
          <div className="rounded-2xl border border-theme bg-card-alt p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Problem Description
            </p>
            <p className="mt-1.5 text-sm text-primary leading-relaxed">
              {activeReport.description}
            </p>
          </div>

          {/* AI Recommendation Box */}
          {(() => {
            const aiData = aiOverrides[activeReport.id] ?? {
              suggested_category: activeReport.suggested_category,
              suggested_priority: activeReport.suggested_priority,
              ai_reason: activeReport.ai_reason,
              ai_status: activeReport.ai_status,
            };
            const needsRetry =
              aiData.ai_status !== "completed" || !aiData.suggested_category;

            return (
              <div className="rounded-2xl border border-[#A88BFF]/40 bg-[#A88BFF]/10 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-primary">
                    <Sparkles className="h-4 w-4 text-[#A88BFF]" />
                    AI Preliminary Suggestion:{" "}
                    <span>
                      {aiData.suggested_category ?? "Manual Review"} ·{" "}
                      {aiData.suggested_priority ?? "—"} Priority
                    </span>
                  </div>
                  {needsRetry && (
                    <button
                      type="button"
                      disabled={retryingAi}
                      onClick={handleRetryAi}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#B91C1C] transition disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${retryingAi ? "animate-spin" : ""}`}
                      />
                      {retryingAi ? "Scanning..." : "Retry AI Triage"}
                    </button>
                  )}
                </div>
                {aiData.ai_reason && (
                  <p className="text-xs text-muted">{aiData.ai_reason}</p>
                )}
              </div>
            );
          })()}

          {feedback && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-700">
              <Bell className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Decision Section: Show Status Summary once accepted/dispatched/resolved/declined; only show Accept/Decline when awaiting review */}
          {(() => {
            const localDecision = decisions[activeReport.id];
            const latestAssignment =
              activeReport.assignments?.[activeReport.assignments.length - 1];
            const isAlreadyProcessed =
              Boolean(localDecision) ||
              activeReport.status === "Assigned" ||
              activeReport.status === "In Progress" ||
              activeReport.status === "Resolved" ||
              activeReport.status === "Declined";

            if (isAlreadyProcessed) {
              const effectiveStatus =
                localDecision?.decision === "declined"
                  ? "Declined"
                  : localDecision?.decision === "accepted"
                    ? "Assigned"
                    : activeReport.status;

              const assignedName =
                localDecision?.teamLeaderName ??
                latestAssignment?.assignee?.name ??
                null;

              return (
                <div className="rounded-2xl border border-theme bg-card-alt p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                      Current Workflow Status
                    </span>
                    <StatusBadge status={effectiveStatus} />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl border border-theme bg-card p-3">
                      <p className="text-[10px] font-bold uppercase text-muted">
                        Official Category &amp; Priority
                      </p>
                      <p className="mt-1 font-bold text-primary">
                        {activeReport.verified_category ??
                          activeReport.suggested_category ??
                          category}{" "}
                        ·{" "}
                        {activeReport.verified_priority ??
                          activeReport.suggested_priority ??
                          priority}{" "}
                        Priority
                      </p>
                    </div>
                    <div className="rounded-xl border border-theme bg-card p-3">
                      <p className="text-[10px] font-bold uppercase text-muted">
                        Assigned Maintenance Leader
                      </p>
                      <p className="mt-1 font-bold text-primary">
                        {assignedName ??
                          (effectiveStatus === "Declined"
                            ? "Not assigned (Declined)"
                            : "Assigned Team")}
                      </p>
                    </div>
                  </div>

                  {(activeReport.decline_reason ||
                    localDecision?.decision === "declined") && (
                    <div className="rounded-xl border border-[#DC2626]/35 bg-[#DC2626]/10 p-3.5 text-xs text-[#DC2626]">
                      <strong>Decline Reason:</strong>{" "}
                      {activeReport.decline_reason ?? localDecision?.reason}
                    </div>
                  )}

                  {latestAssignment?.completion_notes && (
                    <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs text-emerald-700">
                      <strong>Maintenance Completion Notes:</strong>{" "}
                      {latestAssignment.completion_notes}
                    </div>
                  )}

                  {latestAssignment?.completion_image_url && (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 mb-2">
                        Proof of Completion Photo (After Repair)
                      </p>
                      <div className="overflow-hidden rounded-2xl border border-emerald-500/40 bg-card">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={latestAssignment.completion_image_url}
                          alt="Proof of completion"
                          className="h-56 w-full object-cover"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                      Verified Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as IssueCategory)
                      }
                      className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-3.5 py-2.5 text-sm text-primary focus:border-[#DC2626] focus:outline-none"
                    >
                      {ISSUE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                      Verified Priority
                    </label>
                    <select
                      value={priority}
                      onChange={(e) =>
                        setPriority(e.target.value as PriorityLevel)
                      }
                      className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-3.5 py-2.5 text-sm text-primary focus:border-[#DC2626] focus:outline-none"
                    >
                      {PRIORITY_LEVELS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                    <UserCheck className="h-3.5 w-3.5 text-[#DC2626]" />
                    Assign Available Maintenance Team Leader (Notifies Their
                    Dashboard)
                  </label>
                  <select
                    value={assignedTeamId}
                    onChange={(e) => setAssignedTeamId(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-3.5 py-2.5 text-sm text-primary focus:border-[#DC2626] focus:outline-none"
                  >
                    {teamLeaders.map((leader) => (
                      <option key={leader.user_id} value={leader.user_id}>
                        {leader.name} — Available Team Leader
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                    Decision Reason / Notes (Required for Accept or Decline) *
                  </label>
                  <textarea
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Explain why this report is accepted & dispatched, OR why it is declined (e.g., duplicate report, outside city jurisdiction, insufficient details)..."
                    className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-4 py-3 text-sm text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDecision("accepted")}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-emerald-700 transition disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Accept &amp; Notify Team Leader
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDecision("declined")}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-[#DC2626] bg-[#DC2626]/10 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition disabled:opacity-60"
                  >
                    <XCircle className="h-4 w-4" />
                    Decline Report
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
