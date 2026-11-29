import Link from "next/link";
import {
  Wrench,
  Clock,
  CheckCircle2,
  Bell,
  Navigation,
  TrendingUp,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type {
  InfrastructureReport,
  MaintenanceAssignment,
  NotificationItem,
} from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { BentoStatCard } from "@/components/BentoStatCard";
import { DashboardClockBanner } from "@/components/DashboardClockBanner";
import {
  StatusDonutChart,
  WeeklyActivityChart,
} from "@/components/DashboardCharts";
import {
  NeatReportsTable,
  type NeatReportRow,
} from "@/components/NeatReportsTable";

export default async function MaintenanceHomePage() {
  const { userId, profile } = await requireProfile(["Maintenance Personnel"]);
  const supabase = await createClient();

  const [{ data: assignData }, { data: notifData }] = await Promise.all([
    supabase
      .from("maintenance_assignments")
      .select(
        `
        *,
        report:infrastructure_reports(*)
      `
      )
      .eq("assigned_to", userId)
      .order("assigned_at", { ascending: false }),
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const assignments = (assignData ?? []) as MaintenanceAssignment[];
  const notifications = (notifData ?? []) as NotificationItem[];

  const assignedTasks = assignments.filter(
    (a) => a.report?.status === "Assigned"
  );
  const inProgressTasks = assignments.filter(
    (a) => a.report?.status === "In Progress"
  );
  const resolvedTasks = assignments.filter(
    (a) => a.report?.status === "Resolved"
  );
  const completionPct =
    assignments.length > 0
      ? Math.round((resolvedTasks.length / assignments.length) * 100)
      : 0;

  const statusSlices = [
    { label: "Assigned", count: assignedTasks.length, color: "#F59E0B" },
    { label: "In Progress", count: inProgressTasks.length, color: "#0EA5E9" },
    { label: "Resolved", count: resolvedTasks.length, color: "#10B981" },
  ];

  const tableRows: NeatReportRow[] = assignments
    .filter((a): a is MaintenanceAssignment & { report: InfrastructureReport } =>
      Boolean(a.report)
    )
    .map((a) => ({
      id: a.id,
      report: a.report,
      actionHref: `/maintenance/reports?selected=${a.id}`,
      actionLabel: "Open Route",
      dateIso: a.assigned_at,
    }));

  return (
    <AppShell
      profile={profile}
      openCount={assignedTasks.length + inProgressTasks.length}
      totalCount={assignments.length}
    >
      <div className="space-y-6">
        {/* Live Time & Location Header */}
        <DashboardClockBanner
          roleLabel="Maintenance Field Operations"
          title={`Maintenance Dashboard — ${profile.name}`}
          subtitle="Monitor assigned city infrastructure dispatches, field completion statistics, and shortest routes from Panabo City Hall."
          actions={
            <Link
              href="/maintenance/reports"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#DC2626] px-5 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#B91C1C] transition"
            >
              <Navigation className="h-4 w-4" />
              Open Reports &amp; Route Map
            </Link>
          }
        />

        {/* 4 Uniform Red & White KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <BentoStatCard
            title="New dispatches"
            value={assignedTasks.length}
            subtitle="Ready for mobilization"
            href="/maintenance/reports"
            linkLabel="Open route map"
            tone="red"
            icon={Clock}
          />
          <BentoStatCard
            title="In progress"
            value={inProgressTasks.length}
            subtitle="Active field repairs"
            href="/maintenance/reports"
            linkLabel="Update progress"
            tone="white"
            icon={Wrench}
          />
          <BentoStatCard
            title="Resolved tasks"
            value={resolvedTasks.length}
            subtitle="Completed repairs"
            href="/maintenance/reports"
            linkLabel="View completed"
            tone="white"
            icon={CheckCircle2}
          />
          <BentoStatCard
            title="Completion rate"
            value={`${completionPct}%`}
            subtitle={`${assignments.length} total assigned`}
            href="/maintenance/reports"
            linkLabel="All tasks"
            tone="white"
            icon={TrendingUp}
          />
        </div>

        {/* Graphs + Dispatch Notifications Row */}
        <div className="grid gap-5 xl:grid-cols-12 items-stretch">
          <div className="xl:col-span-4">
            <StatusDonutChart
              title="Task Status Distribution"
              subtitle="Current workload breakdown across assigned tasks"
              slices={statusSlices}
            />
          </div>

          <div className="xl:col-span-4">
            <WeeklyActivityChart
              title="7-Day Dispatch Activity"
              subtitle="Assigned tasks received over the past week"
              dates={assignments.map((a) => a.assigned_at)}
            />
          </div>

          {/* Compact Admin Dispatch Notifications */}
          <div className="xl:col-span-4 rounded-[26px] border border-theme bg-card p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DC2626] text-white">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-primary">
                      Admin Dispatch Alerts
                    </h2>
                    <p className="text-[11px] text-muted">
                      Recent notifications from HQ
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#DC2626]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#DC2626]">
                  {notifications.length}
                </span>
              </div>

              {notifications.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-theme bg-card-alt p-6 text-center text-xs text-muted">
                  No recent dispatch notifications yet.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[210px] overflow-y-auto pr-1">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className="rounded-2xl border border-theme bg-card-alt p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-primary">
                          {notif.title}
                        </span>
                        <span className="text-[10px] text-muted shrink-0">
                          {new Date(notif.created_at).toLocaleTimeString(
                            "en-PH",
                            { hour: "2-digit", minute: "2-digit" }
                          )}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted line-clamp-2">
                        {notif.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Neat Assigned Reports Table */}
        <NeatReportsTable
          title="Assigned Infrastructure Tasks"
          subtitle="Tap Open Route on any assignment to launch the animated shortest path from Panabo City Hall."
          rows={tableRows}
          viewAllHref="/maintenance/reports"
          viewAllLabel="All Assigned Tasks"
          emptyMessage="No infrastructure tasks assigned to your team yet."
        />
      </div>
    </AppShell>
  );
}
