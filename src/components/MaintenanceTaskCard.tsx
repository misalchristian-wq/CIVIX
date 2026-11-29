"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Wrench,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import type { MaintenanceAssignment } from "@/lib/types";
import { PriorityBadge, StatusBadge } from "./StatusBadge";

export function MaintenanceTaskCard({
  assignment,
}: {
  assignment: MaintenanceAssignment;
}) {
  const router = useRouter();
  const report = assignment.report;
  const [notes, setNotes] = useState(assignment.completion_notes ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  if (!report) return null;

  async function updateStatus(nextStatus: "In Progress" | "Resolved") {
    setBusy(true);
    setError(null);
    setSaved(null);
    try {
      const res = await fetch(`/api/assignments/${assignment.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          completion_notes: notes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update task status.");
        return;
      }
      setSaved(`Task marked as ${nextStatus}.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[24px] border border-white/10 bg-[#1B1C24] p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={report.status} />
          <PriorityBadge priority={report.verified_priority} />
          {report.verified_category && (
            <span className="border border-white/15 bg-[#0B0B0D] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-300">
              {report.verified_category}
            </span>
          )}
        </div>
        <Link
          href={`/reports/${report.id}`}
          className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF3B1D] hover:text-white"
        >
          Details
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="flex items-start gap-2">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B1D]" />
        <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-white">
          {report.location}
        </h3>
      </div>

      <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
        {report.description}
      </p>

      {error && (
        <div className="flex items-center gap-2 border border-[#FF3B1D]/50 bg-[#FF3B1D]/10 p-3 text-xs text-red-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-[#FF3B1D]" />
          <span>{error}</span>
        </div>
      )}
      {saved && (
        <div className="flex items-center gap-2 border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{saved}</span>
        </div>
      )}

      <div>
        <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
          Progress / Completion Notes
        </label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Record inspection findings, materials used, or completion details..."
          className="mt-1.5 w-full border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF3B1D] focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={busy || report.status === "Resolved"}
          onClick={() => updateStatus("In Progress")}
          className="inline-flex items-center gap-1.5 border border-white/20 bg-transparent px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white hover:border-[#FF3B1D] disabled:opacity-40"
        >
          <Wrench className="h-3.5 w-3.5" />
          Mark In Progress
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => updateStatus("Resolved")}
          className="inline-flex items-center gap-1.5 bg-[#FF3B1D] px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white hover:bg-[#E02E12] disabled:opacity-40"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Mark Resolved
        </button>
      </div>
    </div>
  );
}
