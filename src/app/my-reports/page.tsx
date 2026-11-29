import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { InfrastructureReport } from "@/lib/types";
import { REPORT_STATUSES } from "@/lib/constants";
import { AppShell } from "@/components/AppShell";
import { ReportCard } from "@/components/ReportCard";

export default async function MyReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { userId, profile } = await requireProfile(["Resident"]);
  const { status } = await searchParams;
  const activeFilter =
    status && REPORT_STATUSES.includes(status as never) ? status : "All";

  const supabase = await createClient();
  let query = supabase
    .from("infrastructure_reports")
    .select("*")
    .eq("reporter_id", userId)
    .order("created_at", { ascending: false });

  if (activeFilter !== "All") {
    query = query.eq("status", activeFilter);
  }

  const { data } = await query;
  const reports = (data ?? []) as InfrastructureReport[];

  return (
    <AppShell
      profile={profile}
      openCount={
        reports.filter(
          (r) => r.status !== "Resolved" && r.status !== "Declined"
        ).length
      }
      totalCount={reports.length}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-primary">My Reports</h1>
            <p className="text-xs text-muted">
              Filter and monitor the status of all infrastructure concerns you
              have submitted.
            </p>
          </div>
          <Link
            href="/report"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#DC2626] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#B91C1C] transition"
          >
            <PlusCircle className="h-4 w-4" />
            Upload Report
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          {["All", ...REPORT_STATUSES].map((item) => {
            const isActive = activeFilter === item;
            return (
              <Link
                key={item}
                href={
                  item === "All"
                    ? "/my-reports"
                    : `/my-reports?status=${encodeURIComponent(item)}`
                }
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                  isActive
                    ? "bg-[#DC2626] text-white border-[#DC2626]"
                    : "bg-card text-muted border-theme hover:border-[#DC2626] hover:text-primary"
                }`}
              >
                {item}
              </Link>
            );
          })}
        </div>

        {reports.length === 0 ? (
          <div className="rounded-[24px] border border-theme bg-card p-10 text-center text-xs text-muted">
            No reports found
            {activeFilter !== "All" ? ` with status "${activeFilter}"` : ""}.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reports.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
