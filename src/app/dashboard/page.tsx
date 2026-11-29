import Link from "next/link";
import {
  PlusCircle,
  FileText,
  Clock,
  Wrench,
  CheckCircle2,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { InfrastructureReport } from "@/lib/types";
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
import { EmergencyNotice } from "@/components/EmergencyNotice";

export default async function ResidentDashboardPage() {
  const { userId, profile } = await requireProfile(["Resident"]);

  const supabase = await createClient();
  const { data } = await supabase
    .from("infrastructure_reports")
    .select("*")
    .eq("reporter_id", userId)
    .order("created_at", { ascending: false });

  const reports = (data ?? []) as InfrastructureReport[];
  const total = reports.length;
  const submitted = reports.filter(
    (r) => r.status === "Submitted" || r.status === "Under Review"
  ).length;
  const active = reports.filter(
    (r) => r.status === "Assigned" || r.status === "In Progress"
  ).length;
  const resolved = reports.filter((r) => r.status === "Resolved").length;

  const statusSlices = [
    {
      label: "Submitted",
      count: reports.filter((r) => r.status === "Submitted").length,
      color: "#DC2626",
    },
    {
      label: "Under Review",
      count: reports.filter((r) => r.status === "Under Review").length,
      color: "#F59E0B",
    },
    {
      label: "Assigned",
      count: reports.filter((r) => r.status === "Assigned").length,
      color: "#F97316",
    },
    {
      label: "In Progress",
      count: reports.filter((r) => r.status === "In Progress").length,
      color: "#0EA5E9",
    },
    {
      label: "Resolved",
      count: resolved,
      color: "#10B981",
    },
    {
      label: "Declined",
      count: reports.filter((r) => r.status === "Declined").length,
      color: "#71717A",
    },
  ];

  const tableRows: NeatReportRow[] = reports.map((r) => ({
    id: r.id,
    report: r,
    actionHref: `/reports/${r.id}`,
    actionLabel: "Track",
    dateIso: r.created_at,
  }));

  return (
    <AppShell
      profile={profile}
      openCount={submitted + active}
      totalCount={total}
    >
      <div className="space-y-6">
        {/* Live Time & Location Header */}
        <DashboardClockBanner
          roleLabel="Resident Portal"
          title={`Welcome back, ${profile.name}`}
          subtitle="Report public infrastructure concerns in Panabo City and track every stage from review to completion."
          actions={
            <Link
              href="/report"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#DC2626] px-5 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#B91C1C] transition"
            >
              <PlusCircle className="h-4 w-4" />
              Upload Report
            </Link>
          }
        />

        {/* 4 Uniform Red & White KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <BentoStatCard
            title="Total submitted"
            value={total}
            subtitle="All your reports"
            href="/my-reports"
            tone="red"
            icon={FileText}
          />
          <BentoStatCard
            title="Pending review"
            value={submitted}
            subtitle="Awaiting verification"
            href="/my-reports?status=Submitted"
            tone="white"
            icon={Clock}
          />
          <BentoStatCard
            title="Active repairs"
            value={active}
            subtitle="Assigned to crews"
            href="/my-reports?status=In%20Progress"
            tone="white"
            icon={Wrench}
          />
          <BentoStatCard
            title="Resolved issues"
            value={resolved}
            subtitle="Completed & logged"
            href="/my-reports?status=Resolved"
            tone="white"
            icon={CheckCircle2}
          />
        </div>

        {/* Graphs & Statistics Row */}
        <div className="grid gap-5 xl:grid-cols-12 items-stretch">
          <div className="xl:col-span-4">
            <StatusDonutChart
              title="My Report Statuses"
              subtitle="Progress of your submitted concerns"
              slices={statusSlices}
            />
          </div>
          <div className="xl:col-span-4">
            <WeeklyActivityChart
              title="7-Day Submission Activity"
              subtitle="Your reports submitted over the last 7 days"
              dates={reports.map((r) => r.created_at)}
            />
          </div>
          <div className="xl:col-span-4">
            <CategoryBreakdownCard
              reports={reports}
              title="My Reported Categories"
            />
          </div>
        </div>

        {/* Neat List of My Reports */}
        <NeatReportsTable
          title="My Submitted Reports"
          subtitle="Track live status changes, AI classifications, and administrator feedback."
          rows={tableRows}
          viewAllHref="/my-reports"
          viewAllLabel="View All My Reports"
          emptyMessage="You haven't submitted any infrastructure reports yet. Click Upload Report above to submit your first concern."
        />

        <EmergencyNotice />
      </div>
    </AppShell>
  );
}
