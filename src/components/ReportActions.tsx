"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  UserCheck,
  Pencil,
  Trash2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import {
  ISSUE_CATEGORIES,
  PRIORITY_LEVELS,
  type IssueCategory,
  type PriorityLevel,
  type UserRole,
} from "@/lib/constants";
import type { InfrastructureReport, Profile } from "@/lib/types";

interface ReportActionsProps {
  report: InfrastructureReport;
  viewerRole: UserRole;
  viewerId: string;
  maintenanceStaff: Profile[];
}

export function ReportActions({
  report,
  viewerRole,
  viewerId,
  maintenanceStaff,
}: ReportActionsProps) {
  const router = useRouter();
  const isOwner = report.reporter_id === viewerId;
  const isAdmin = viewerRole === "Administrator";
  const canResidentModify = isOwner && report.status === "Submitted";

  const [editing, setEditing] = useState(false);
  const [editLocation, setEditLocation] = useState(report.location);
  const [editDescription, setEditDescription] = useState(report.description);

  const [category, setCategory] = useState<IssueCategory>(
    report.verified_category ??
      report.suggested_category ??
      "General Maintenance"
  );
  const [priority, setPriority] = useState<PriorityLevel>(
    report.verified_priority ?? report.suggested_priority ?? "Medium"
  );
  const [reviewNotes, setReviewNotes] = useState("");
  const [selectedStaff, setSelectedStaff] = useState<string>(
    maintenanceStaff[0]?.user_id ?? ""
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleResidentUpdate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/reports/${report.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: editLocation,
          description: editDescription,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update report.");
        return;
      }
      setEditing(false);
      setFeedback("Report updated and re-evaluated by AI.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        "Are you sure you want to permanently delete this infrastructure report?"
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/reports/${report.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to delete report.");
        return;
      }
      router.push(isAdmin ? "/admin" : "/my-reports");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleAdminReview(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/reports/${report.id}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verified_category: category,
          verified_priority: priority,
          notes: reviewNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save verification.");
        return;
      }
      setReviewNotes("");
      setFeedback(
        "Classification and priority verified. Report is ready for dispatch."
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStaff) {
      setError("Please select a Maintenance Team Leader.");
      return;
    }
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          report_id: report.id,
          assigned_to: selectedStaff,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to assign maintenance personnel.");
        return;
      }
      setFeedback("Maintenance task dispatched successfully.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const isVerified = Boolean(
    report.verified_category && report.verified_priority
  );

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#DC2626]/40 bg-[#DC2626]/10 p-4 text-xs text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {feedback && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-600">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {canResidentModify && (
        <div className="rounded-[24px] border border-theme bg-card p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-primary">
                Manage Your Submitted Report
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Edit or withdraw this report before an administrator begins
                review.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-theme bg-card-alt px-3.5 py-2 text-xs font-bold text-primary hover:border-[#DC2626] transition"
              >
                <Pencil className="h-3.5 w-3.5" />
                {editing ? "Cancel" : "Edit"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DC2626]/40 bg-[#DC2626]/10 px-3.5 py-2 text-xs font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>

          {editing && (
            <form onSubmit={handleResidentUpdate} className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted">
                  Location
                </label>
                <input
                  type="text"
                  required
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-4 py-2.5 text-sm text-primary focus:border-[#DC2626] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted">
                  Description
                </label>
                <textarea
                  rows={4}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-4 py-2.5 text-sm text-primary focus:border-[#DC2626] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-2xl bg-[#DC2626] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
              >
                {busy ? "Saving..." : "Save Changes"}
              </button>
            </form>
          )}
        </div>
      )}

      {isAdmin && (
        <div className="space-y-6">
          <form
            onSubmit={handleAdminReview}
            className="rounded-[26px] border border-theme bg-card p-6 shadow-sm space-y-5"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#DC2626]" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-primary">
                Administrator AI Verification (Human-in-the-Loop)
              </h3>
            </div>
            <p className="text-xs text-muted">
              Review the AI suggestion and approve or override the official
              category and priority before assigning maintenance personnel.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                  Verified Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as IssueCategory)}
                  className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-3.5 py-2.5 text-sm text-primary focus:border-[#DC2626] focus:outline-none"
                >
                  {ISSUE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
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
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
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
              <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                Verification Notes (Optional)
              </label>
              <input
                type="text"
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Reason for accepting or overriding AI suggestion..."
                className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-4 py-2.5 text-sm text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#DC2626] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#B91C1C] disabled:opacity-60 transition"
              >
                <CheckCircle2 className="h-4 w-4" />
                {busy ? "Saving..." : "Verify Classification"}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-[#DC2626]/40 bg-[#DC2626]/10 px-4 py-2.5 text-xs font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Report
              </button>
            </div>
          </form>

          <form
            onSubmit={handleAssign}
            className="rounded-[26px] border border-theme bg-card p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#DC2626]" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-primary">
                Dispatch Maintenance Team Leader
              </h3>
            </div>

            {!isVerified ? (
              <p className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs font-medium text-amber-700">
                Verify the category and priority above first to unlock
                maintenance task dispatch.
              </p>
            ) : maintenanceStaff.length === 0 ? (
              <p className="rounded-2xl border border-theme bg-card-alt p-3.5 text-xs text-muted">
                No users currently have the{" "}
                <strong className="text-primary">Maintenance Personnel</strong>{" "}
                role. Promote a user in Team Leaders first.
              </p>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3">
                <select
                  value={selectedStaff}
                  onChange={(e) => setSelectedStaff(e.target.value)}
                  className="flex-1 rounded-2xl border border-theme bg-input px-4 py-2.5 text-sm text-primary focus:border-[#DC2626] focus:outline-none"
                >
                  {maintenanceStaff.map((staff) => (
                    <option key={staff.user_id} value={staff.user_id}>
                      {staff.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#DC2626] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#B91C1C] transition disabled:opacity-60"
                >
                  <UserCheck className="h-4 w-4" />
                  {busy ? "Dispatching..." : "Dispatch Task"}
                </button>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
