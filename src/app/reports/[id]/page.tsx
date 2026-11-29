import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Sparkles,
  CheckCircle2,
  Clock,
  Wrench,
  User,
} from "lucide-react";
import { requireProfile, getHomePathForRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type {
  InfrastructureReport,
  Profile,
  StatusHistoryEntry,
} from "@/lib/types";
import { PriorityBadge, StatusBadge } from "@/components/StatusBadge";
import { ReportActions } from "@/components/ReportActions";
import { AppShell } from "@/components/AppShell";

export default async function ReportDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { userId, profile } = await requireProfile([
    "Resident",
    "Administrator",
    "Maintenance Personnel",
  ]);
  const supabase = await createClient();

  const { data: reportData } = await supabase
    .from("infrastructure_reports")
    .select(
      `
      *,
      reporter:profiles!infrastructure_reports_reporter_id_fkey(name),
      assignments:maintenance_assignments(
        id,
        report_id,
        assigned_to,
        assigned_at,
        completion_notes,
        completion_image_url,
        assignee:profiles!maintenance_assignments_assigned_to_fkey(user_id, name, role)
      )
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (!reportData) {
    notFound();
  }

  const report = reportData as InfrastructureReport;

  const { data: historyData } = await supabase
    .from("status_history")
    .select(
      `
      *,
      actor:profiles!status_history_changed_by_fkey(name, role)
    `
    )
    .eq("report_id", id)
    .order("changed_at", { ascending: true });

  const history = (historyData ?? []) as StatusHistoryEntry[];

  let maintenanceStaff: Profile[] = [];
  if (profile.role === "Administrator") {
    const { data: staffData } = await supabase
      .from("profiles")
      .select("user_id, name, role, created_at")
      .eq("role", "Maintenance Personnel")
      .order("name", { ascending: true });
    maintenanceStaff = (staffData ?? []) as Profile[];
  }

  const latestAssignment = report.assignments?.[report.assignments.length - 1];
  const backHref = getHomePathForRole(profile.role);

  return (
    <AppShell profile={profile}>
      <div className="w-full space-y-6">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted hover:text-[#DC2626] transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Workspace
        </Link>

        {/* Main Report Card */}
        <div className="rounded-[26px] border border-theme border-t-4 border-t-[#DC2626] bg-card p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={report.status} />
              <PriorityBadge
                priority={report.verified_priority ?? report.suggested_priority}
                isSuggested={!report.verified_priority}
              />
            </div>
            <span className="text-xs font-mono font-semibold text-muted">
              CASE #{report.id.slice(0, 8).toUpperCase()}
            </span>
          </div>

          <div className="mt-5 flex items-start gap-2.5">
            <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#DC2626]" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-primary">
              {report.location}
            </h1>
          </div>

          <p className="mt-4 text-sm sm:text-base text-muted leading-relaxed whitespace-pre-line">
            {report.description}
          </p>

          {report.status === "Declined" && report.decline_reason && (
            <div className="mt-5 rounded-2xl border border-[#DC2626]/40 bg-[#DC2626]/10 p-4 text-xs text-[#DC2626]">
              <strong>Declined Reason:</strong> {report.decline_reason}
            </div>
          )}

          {report.image_url && (
            <div className="mt-5 overflow-hidden rounded-2xl border border-theme bg-card-alt">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={report.image_url}
                alt={`Reported infrastructure damage at ${report.location}`}
                className="max-h-80 w-full object-cover"
              />
            </div>
          )}

          <div className="mt-6 grid gap-3 border-t border-theme pt-5 sm:grid-cols-3 text-xs text-muted">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-[#DC2626]" />
              <span>
                Reported by:{" "}
                <strong className="text-primary">
                  {report.reporter?.name ?? "Resident"}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#DC2626]" />
              <span>
                Submitted:{" "}
                <strong className="text-primary">
                  {new Date(report.created_at).toLocaleString("en-PH")}
                </strong>
              </span>
            </div>
            {latestAssignment && (
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#DC2626]" />
                <span>
                  Assigned to:{" "}
                  <strong className="text-primary">
                    {latestAssignment.assignee?.name ?? "Maintenance"}
                  </strong>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* AI Recommendation vs Verified Decision */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-[24px] border border-[#DC2626]/30 bg-[#DC2626]/[0.05] p-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#DC2626]">
              <Sparkles className="h-4 w-4" />
              AI Recommendation (Preliminary)
            </div>
            {report.ai_status === "completed" && report.suggested_category ? (
              <div className="mt-4 space-y-2 text-sm text-muted">
                <p>
                  <span>Category:</span>{" "}
                  <strong className="text-primary">
                    {report.suggested_category}
                  </strong>
                </p>
                <p>
                  <span>Priority:</span>{" "}
                  <strong className="text-primary">
                    {report.suggested_priority}
                  </strong>
                </p>
                {report.ai_reason && (
                  <p className="text-xs text-muted leading-relaxed pt-1">
                    <strong className="text-primary">Rationale:</strong>{" "}
                    {report.ai_reason}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs text-muted">
                {report.ai_reason ||
                  "AI recommendation unavailable. Queued for manual administrator classification."}
              </p>
            )}
          </div>

          <div className="rounded-[24px] border border-theme bg-card p-6 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
              Administrator Verified Decision
            </div>
            {report.verified_category && report.verified_priority ? (
              <div className="mt-4 space-y-2 text-sm text-muted">
                <p>
                  <span>Official Category:</span>{" "}
                  <strong className="text-emerald-600">
                    {report.verified_category}
                  </strong>
                </p>
                <p>
                  <span>Official Priority:</span>{" "}
                  <strong className="text-emerald-600">
                    {report.verified_priority}
                  </strong>
                </p>
                {latestAssignment?.completion_notes && (
                  <div className="mt-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700">
                    <strong>Completion Notes:</strong>{" "}
                    {latestAssignment.completion_notes}
                  </div>
                )}
                {latestAssignment?.completion_image_url && (
                  <div className="mt-3 overflow-hidden rounded-2xl border border-emerald-500/40 bg-card-alt">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 border-b border-emerald-500/30">
                      Proof of Completion (After Repair)
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={latestAssignment.completion_image_url}
                      alt="Maintenance completion proof"
                      className="h-48 w-full object-cover"
                    />
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-4 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs font-medium text-amber-700">
                Pending Administrator Review — AI recommendations are not
                official until verified by an authorized city administrator.
              </p>
            )}
          </div>
        </div>

        {/* Role-Specific Actions (Strictly Enforced by profile.role) */}
        <ReportActions
          report={report}
          viewerRole={profile.role}
          viewerId={userId}
          maintenanceStaff={maintenanceStaff}
        />

        {/* Chronological Status History */}
        <div className="rounded-[26px] border border-theme bg-card p-6 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wider text-primary mb-5">
            Chronological Status History
          </h2>
          {history.length === 0 ? (
            <p className="text-xs text-muted">No status history recorded yet.</p>
          ) : (
            <ol className="relative border-l-2 border-[#DC2626]/30 ml-2.5 space-y-6">
              {history.map((entry) => (
                <li key={entry.id} className="ml-6">
                  <span className="absolute -left-[7px] mt-1 flex h-3 w-3 rounded-full bg-[#DC2626]" />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge status={entry.new_status} />
                    <span className="text-xs text-muted">
                      {new Date(entry.changed_at).toLocaleString("en-PH")}
                    </span>
                  </div>
                  {entry.notes && (
                    <p className="mt-2 text-sm text-primary">{entry.notes}</p>
                  )}
                  <p className="mt-1 text-xs text-muted">
                    Updated by{" "}
                    <strong className="text-primary">
                      {entry.actor?.name ?? "System"}
                    </strong>
                    {entry.actor?.role ? ` (${entry.actor.role})` : ""}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </AppShell>
  );
}
