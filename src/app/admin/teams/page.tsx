import Link from "next/link";
import {
  Users,
  Wrench,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  Clock,
  ShieldCheck,
  MapPin,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { MaintenanceAssignment, Profile } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { BentoStatCard } from "@/components/BentoStatCard";
import { StatusDonutChart } from "@/components/DashboardCharts";
import { AdminUserManager } from "@/components/AdminUserManager";

export default async function AdminTeamLeadersPage() {
  const { userId, profile } = await requireProfile(["Administrator"]);
  const supabase = await createClient();

  const [{ data: usersData }, { data: assignData }, { data: reportsData }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("user_id, name, role, created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("maintenance_assignments")
        .select(
          "*, report:infrastructure_reports(id, location, status, created_at, resolved_at)"
        )
        .order("assigned_at", { ascending: false }),
      supabase.from("infrastructure_reports").select("status"),
    ]);

  const allUsers = (usersData ?? []) as Profile[];
  const assignments = (assignData ?? []) as MaintenanceAssignment[];
  const allReports = reportsData ?? [];

  const teamLeaders = allUsers.filter(
    (u) => u.role === "Maintenance Personnel"
  );
  const adminCount = allUsers.filter((u) => u.role === "Administrator").length;
  const residentCount = allUsers.filter((u) => u.role === "Resident").length;

  const totalActiveAssignments = assignments.filter(
    (a) => a.report?.status !== "Resolved" && a.report?.status !== "Declined"
  ).length;
  const totalCompletedAssignments = assignments.filter(
    (a) => a.report?.status === "Resolved"
  ).length;
  const teamCompletionPct =
    assignments.length > 0
      ? Math.round((totalCompletedAssignments / assignments.length) * 100)
      : 0;
  const awaitingDispatchCount = allReports.filter(
    (r) => r.status === "Submitted" || r.status === "Under Review"
  ).length;

  const leaderStats = teamLeaders.map((leader) => {
    const leaderTasks = assignments.filter(
      (a) => a.assigned_to === leader.user_id
    );
    const activeTasks = leaderTasks.filter(
      (a) => a.report?.status !== "Resolved" && a.report?.status !== "Declined"
    );
    const completedTasks = leaderTasks.filter(
      (a) => a.report?.status === "Resolved"
    );
    const completionPct =
      leaderTasks.length > 0
        ? Math.round((completedTasks.length / leaderTasks.length) * 100)
        : 0;

    const hours = completedTasks
      .filter((a) => a.report?.created_at && a.report?.resolved_at)
      .map((a) =>
        Math.max(
          0,
          (new Date(a.report!.resolved_at!).getTime() -
            new Date(a.report!.created_at).getTime()) /
            (1000 * 60 * 60)
        )
      );
    const avgHours =
      hours.length > 0
        ? `${(hours.reduce((s, h) => s + h, 0) / hours.length).toFixed(1)}h`
        : "—";

    return {
      leader,
      total: leaderTasks.length,
      activeCount: activeTasks.length,
      completedCount: completedTasks.length,
      completionPct,
      avgHours,
      isAvailable: activeTasks.length === 0,
      statusLabel:
        activeTasks.length === 0
          ? "Available"
          : activeTasks.length >= 3
            ? "Busy"
            : "On Duty",
      latestActiveLocation: activeTasks[0]?.report?.location ?? null,
    };
  });

  const availableLeaderCount = leaderStats.filter((l) => l.isAvailable).length;

  const workloadSlices = [
    {
      label: "Assigned / Active",
      count: totalActiveAssignments,
      color: "#F59E0B",
    },
    {
      label: "Resolved",
      count: totalCompletedAssignments,
      color: "#10B981",
    },
    {
      label: "Awaiting Dispatch",
      count: awaitingDispatchCount,
      color: "#DC2626",
    },
  ];

  return (
    <AppShell
      profile={profile}
      openCount={
        allReports.filter(
          (r) => r.status !== "Resolved" && r.status !== "Declined"
        ).length
      }
      totalCount={allReports.length}
    >
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-primary">
              Maintenance Team Leaders &amp; Accounts
            </h1>
            <p className="mt-1 text-xs text-muted">
              Monitor crew performance statistics, field readiness, and manage
              authorized CIVIX accounts (Create, Edit, Role Assignment &amp;
              Delete).
            </p>
          </div>
          <Link
            href="/admin/reports"
            className="inline-flex items-center gap-2 rounded-2xl border border-theme bg-card px-4 py-2.5 text-xs font-bold text-primary hover:border-[#DC2626] hover:text-[#DC2626] transition"
          >
            Dispatch Queue ({awaitingDispatchCount})
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Top 4 Uniform Red & White Team KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <BentoStatCard
            title="Team leaders"
            value={teamLeaders.length}
            subtitle={`${availableLeaderCount} available for dispatch`}
            href="/admin/reports"
            linkLabel="Dispatch crew"
            tone="red"
            icon={Users}
          />
          <BentoStatCard
            title="Active field tasks"
            value={totalActiveAssignments}
            subtitle={`${awaitingDispatchCount} awaiting assignment`}
            href="/admin/reports"
            linkLabel="View queue"
            tone="white"
            icon={Wrench}
          />
          <BentoStatCard
            title="Team completion"
            value={`${teamCompletionPct}%`}
            subtitle={`${totalCompletedAssignments} of ${assignments.length} tasks done`}
            href="/analytics"
            linkLabel="Full analytics"
            tone="white"
            icon={TrendingUp}
          />
          <BentoStatCard
            title="Total accounts"
            value={allUsers.length}
            subtitle={`${adminCount} admin · ${teamLeaders.length} crew · ${residentCount} resident`}
            href="#user-management"
            linkLabel="Manage users"
            tone="white"
            icon={ShieldCheck}
          />
        </div>

        {/* Team Statistics & Workload Row */}
        <div className="grid gap-5 xl:grid-cols-12 items-stretch">
          <div className="xl:col-span-5">
            <StatusDonutChart
              title="Dispatch & Crew Workload"
              subtitle="Ratio of resolved field work vs active & queued dispatches"
              slices={workloadSlices}
            />
          </div>

          <div
            className="civix-fade-up xl:col-span-7 rounded-[26px] border border-theme bg-card p-6 shadow-sm flex flex-col justify-between gap-5"
            style={{ animationDelay: "80ms" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-primary">
                  Team Leader Performance Statistics
                </h2>
                <p className="text-xs text-muted">
                  Completion rate, active load, and average repair turnaround
                  per crew leader
                </p>
              </div>
              <span className="rounded-full bg-[#DC2626]/10 px-3 py-1 text-[11px] font-bold text-[#DC2626]">
                {teamLeaders.length}{" "}
                {teamLeaders.length === 1 ? "Active Leader" : "Active Leaders"}
              </span>
            </div>

            {leaderStats.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-theme bg-card-alt p-8 text-center text-xs text-muted">
                No Maintenance Personnel yet. Create a new Maintenance Personnel
                account or promote a resident below.
              </div>
            ) : (
              <div className="space-y-4">
                {leaderStats.map((item, idx) => (
                  <div
                    key={item.leader.user_id}
                    className="rounded-2xl border border-theme bg-card-alt p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] text-[11px] font-extrabold text-white">
                          {item.leader.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-primary truncate">
                            {item.leader.name}
                          </p>
                          <p className="text-[11px] text-muted">
                            {item.completedCount} completed · {item.activeCount}{" "}
                            active · Avg {item.avgHours}
                          </p>
                        </div>
                      </div>

                      <span className="text-xs font-extrabold text-[#DC2626]">
                        {item.completionPct}% done
                      </span>
                    </div>

                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-input">
                      <div
                        className="civix-width-grow h-full rounded-full bg-gradient-to-r from-[#B91C1C] to-[#DC2626]"
                        style={{
                          width: `${item.completionPct}%`,
                          animationDelay: `${idx * 80}ms`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Account Role Distribution Mini-Strip */}
            <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-theme text-center">
              <div className="rounded-2xl bg-card-alt border border-theme py-2.5 px-2">
                <p className="text-lg font-extrabold text-[#DC2626]">
                  {adminCount}
                </p>
                <p className="text-[10px] font-bold uppercase text-muted">
                  Admins
                </p>
              </div>
              <div className="rounded-2xl bg-card-alt border border-theme py-2.5 px-2">
                <p className="text-lg font-extrabold text-primary">
                  {teamLeaders.length}
                </p>
                <p className="text-[10px] font-bold uppercase text-muted">
                  Maintenance
                </p>
              </div>
              <div className="rounded-2xl bg-card-alt border border-theme py-2.5 px-2">
                <p className="text-lg font-extrabold text-primary">
                  {residentCount}
                </p>
                <p className="text-[10px] font-bold uppercase text-muted">
                  Residents
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Team Leader Roster Cards (Uniform Red & White) */}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {leaderStats.map((item) => (
            <div
              key={item.leader.user_id}
              className="civix-fade-up rounded-[24px] border border-theme bg-card p-5 shadow-sm hover:border-[#DC2626]/40 transition space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#DC2626] text-sm font-extrabold text-white shadow-sm">
                    {item.leader.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-primary truncate">
                      {item.leader.name}
                    </p>
                    <p className="text-xs text-muted">
                      Maintenance Team Leader
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                    item.isAvailable
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : item.activeCount >= 3
                        ? "bg-[#DC2626]/15 text-[#DC2626]"
                        : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {item.statusLabel}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-card-alt border border-theme p-3">
                  <p className="text-[10px] font-bold uppercase text-muted flex items-center gap-1">
                    <Wrench className="h-3 w-3 text-[#DC2626]" />
                    Active
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-primary">
                    {item.activeCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-card-alt border border-theme p-3">
                  <p className="text-[10px] font-bold uppercase text-muted flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    Done
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-emerald-600">
                    {item.completedCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-card-alt border border-theme p-3">
                  <p className="text-[10px] font-bold uppercase text-muted flex items-center gap-1">
                    <Clock className="h-3 w-3 text-[#DC2626]" />
                    Avg
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-primary">
                    {item.avgHours}
                  </p>
                </div>
              </div>

              {item.latestActiveLocation && (
                <div className="rounded-xl border border-theme bg-card-alt px-3 py-2 text-[11px] text-muted flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                  <span className="truncate">
                    Active site:{" "}
                    <strong className="text-primary">
                      {item.latestActiveLocation}
                    </strong>
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Full CRUD User Management Section */}
        <div id="user-management">
          <AdminUserManager users={allUsers} currentAdminId={userId} />
        </div>
      </div>
    </AppShell>
  );
}
