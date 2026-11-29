import type { PriorityLevel, ReportStatus } from "@/lib/constants";
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  Wrench,
  Eye,
  XCircle,
} from "lucide-react";

export function StatusBadge({ status }: { status: ReportStatus }) {
  const styles: Record<ReportStatus, string> = {
    Submitted: "bg-[#FF3B1D]/15 text-[#DC2626] border-[#DC2626]/40",
    "Under Review": "bg-amber-500/15 text-amber-600 border-amber-500/40",
    Assigned: "bg-orange-500/15 text-orange-600 border-orange-500/40",
    "In Progress": "bg-sky-500/15 text-sky-600 border-sky-500/40",
    Resolved: "bg-emerald-500/15 text-emerald-600 border-emerald-500/40",
    Declined: "bg-zinc-500/15 text-zinc-500 border-zinc-500/40",
  };

  const Icon =
    status === "Resolved"
      ? CheckCircle2
      : status === "Declined"
        ? XCircle
        : status === "In Progress" || status === "Assigned"
          ? Wrench
          : status === "Under Review"
            ? Eye
            : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${styles[status]}`}
    >
      <Icon className="h-3 w-3" />
      {status}
    </span>
  );
}

export function PriorityBadge({
  priority,
  isSuggested = false,
}: {
  priority: PriorityLevel | null;
  isSuggested?: boolean;
}) {
  if (!priority) {
    return (
      <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
        Unassigned
      </span>
    );
  }

  const styles: Record<PriorityLevel, string> = {
    High: "bg-[#FF3B1D] text-white border-[#FF3B1D]",
    Medium: "bg-amber-500/20 text-amber-300 border-amber-500/50",
    Low: "bg-zinc-800 text-zinc-300 border-zinc-700",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${styles[priority]}`}
    >
      {priority === "High" && <AlertTriangle className="h-3 w-3" />}
      {isSuggested ? `AI · ${priority}` : `${priority} Priority`}
    </span>
  );
}
