import Link from "next/link";
import {
  FileText,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Users,
  ArrowRight,
  Map as MapIcon,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { InfrastructureReport, Profile } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { BentoStatCard } from "@/components/BentoStatCard";
import { DashboardClockBanner } from "@/components/DashboardClockBanner";
import {
  CategoryBreakdownCard,
  StatusDonutChart,
  WeeklyActivityChart,
} from "@/components/DashboardCharts";
import {
  NeatReportsTable,
  type NeatReportRow,
} from "@/components/NeatReportsTable";

export default async function AdminHomePage() {
  const { profile } = await requireProfile(["Administrator"]);
  const supabase = await createClient();

  const [{ data: reportsData }, { data: staffData }] = await Promise.all([
    supabase
      .from("infrastructure_reports")
      .select(
        `
        *,
        reporter:profiles!infrastructure_reports_reporter_id_fkey(name)
      `
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("user_id, name, role, created_at")
      .eq("role", "Maintenance Personnel")
      .order("name", { ascending: true }),
  ]);

  const allReports = (reportsData ?? []) as InfrastructureReport[];
  const teamLeaders = (staffData ?? []) as Profile[];

  const total = allReports.length;
  const openReports = allReports.filter(
    (r) => r.status !== "Resolved" && r.status !== "Declined"
  );
  const criticalAlerts = allReports.filter(
    (r) =>
      (r.verified_priority ?? r.suggested_priority) === "High" &&
      r.status !== "Resolved" &&
      r.status !== "Declined"
  ).length;
  const resolvedCount = allReports.filter(
    (r) => r.status === "Resolved"
  ).length;
  const resolvedPct = total > 0 ? Math.round((resolvedCount / total) * 100) : 0;

  const verifiedWithAi = allReports.filter(
    (r) => r.suggested_category && r.verified_category
  );
  const agreedCount = verifiedWithAi.filter(
    (r) => r.suggested_category === r.verified_category
  ).length;
  const aiAgreement =
    verifiedWithAi.length > 0
      ? `${Math.round((agreedCount / verifiedWithAi.length) * 100)}%`
      : "—";

  const statusSlices = [
    {
      label: "Submitted",
      count: allReports.filter((r) => r.status === "Submitted").length,
      color: "#DC2626",
    },
    {
      label: "Under Review",
      count: allReports.filter((r) => r.status === "Under Review").length,
      color: "#F59E0B",
    },
    {
      label: "Assigned",
      count: allReports.filter((r) => r.status === "Assigned").length,
      color: "#F97316",
    },
    {
      label: "In Progress",
      count: allReports.filter((r) => r.status === "In Progress").length,
      color: "#0EA5E9",
    },
    {
      label: "Resolved",
      count: resolvedCount,
      color: "#10B981",
    },
    {
      label: "Declined",
      count: allReports.filter((r) => r.status === "Declined").length,
      color: "#71717A",
    },
  ];

  const tableRows: NeatReportRow[] = allReports.map((r) => ({
    id: r.id,
    report: r,
    actionHref: `/reports/${r.id}`,
    actionLabel: "Inspect",
    dateIso: r.created_at,
  }));

  return (
    <AppShell
      profile={profile}
      openCount={openReports.length}
      totalCount={total}
    >
      <div className="space-y-6">
        {/* Live Time & Location Header */}
        <DashboardClockBanner
          roleLabel="City Administrator Command Center"
          title="Infrastructure Dispatch & Analytics"
          subtitle={`Signed in as ${profile.name}. Monitor incoming Panabo City reports, AI triage accuracy, and maintenance team readiness.`}
          actions={
            <div className="flex flex-wrap gap-2">
              <Link
                href="/admin/reports"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#DC2626] px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#B91C1C] transition"
              >
                Review Reports
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/admin/map"
                className="inline-flex items-center gap-2 rounded-2xl border border-theme bg-card-alt px-4 py-3 text-xs font-bold text-primary hover:border-[#DC2626] transition"
              >
                <MapIcon className="h-3.5 w-3.5" />
                City Map
              </Link>
            </div>
          }
        />

        {/* 4 Uniform Red & White KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <BentoStatCard
            title="Active reports"
            value={openReports.length}
            subtitle={`Total: ${total} recorded`}
            href="/admin/reports"
            linkLabel="View reports"
            tone="red"
            icon={FileText}
            tilt="left"
          />
          <BentoStatCard
            title="Critical alerts"
            value={criticalAlerts}
            subtitle="High priority hazards"
            href="/admin/reports"
            linkLabel="Review now"
            tone="white"
            icon={AlertTriangle}
            tilt="right"
          />
          <BentoStatCard
            title="Resolution rate"
            value={`${resolvedPct}%`}
            subtitle={`${resolvedCount} completed repairs`}
            href="/admin/reports"
            linkLabel="See resolved"
            tone="white"
            icon={CheckCircle2}
          />
          <BentoStatCard
            title="AI agreement"
            value={aiAgreement}
            subtitle={`Target ≥85% (${agreedCount}/${verifiedWithAi.length})`}
            href="/admin/teams"
            linkLabel="Team leaders"
            tone="white"
            icon={Sparkles}
          />
        </div>

        {/* Graphs & Statistics Row */}
        <div className="grid gap-5 xl:grid-cols-12 items-stretch">
          <div className="xl:col-span-4">
            <StatusDonutChart
              title="Citywide Status Breakdown"
              subtitle="Distribution across all report lifecycle stages"
              slices={statusSlices}
            />
          </div>
          <div className="xl:col-span-4">
            <WeeklyActivityChart
              title="7-Day Incoming Reports"
              subtitle="Daily citizen reports received in Panabo City"
              dates={allReports.map((r) => r.created_at)}
            />
          </div>
          <div className="xl:col-span-4">
            <CategoryBreakdownCard
              reports={allReports}
              title="Category Distribution"
            />
          </div>
        </div>

        {/* Available Team Leaders Strip */}
        <div className="rounded-[26px] border border-theme bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <h2 className="text-sm font-bold text-primary flex items-center gap-2">
              <Users className="h-4 w-4 text-[#DC2626]" />
              Available Maintenance Team Leaders ({teamLeaders.length})
            </h2>
            <Link
              href="/admin/teams"
              className="text-xs font-bold text-[#DC2626] hover:underline"
            >
              Manage Roles &amp; Teams →
            </Link>
          </div>
          {teamLeaders.length === 0 ? (
            <p className="text-xs text-muted">
              No Maintenance Personnel assigned yet. Promote an account in Team
              Leaders.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {teamLeaders.map((leader) => (
                <div
                  key={leader.user_id}
                  className="flex items-center justify-between rounded-2xl border border-theme bg-card-alt p-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#9BF4B8] text-[11px] font-extrabold text-[#111216]">
                      {leader.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-primary">
                        {leader.name}
                      </p>
                      <p className="text-[10px] text-muted">Team Leader</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                    Active
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Neat List of Recent Citizen Reports */}
        <NeatReportsTable
          title="Recent Citizen Infrastructure Reports"
          subtitle="Click Inspect to verify AI suggestions, view full timelines, or manage reports."
          rows={tableRows}
          viewAllHref="/admin/reports"
          viewAllLabel="Review Queue"
          showReporter
          emptyMessage="No citizen infrastructure reports submitted yet."
        />
      </div>
    </AppShell>
  );
}
