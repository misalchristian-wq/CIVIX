import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { InfrastructureReport, Profile } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { AdminReportReviewList } from "@/components/AdminReportReviewList";

export default async function AdminViewReportsPage() {
  const { profile } = await requireProfile(["Administrator"]);
  const supabase = await createClient();

  const [{ data: reportsData }, { data: staffData }] = await Promise.all([
    supabase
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
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("user_id, name, role, created_at")
      .eq("role", "Maintenance Personnel")
      .order("name", { ascending: true }),
  ]);

  const reports = (reportsData ?? []) as InfrastructureReport[];
  const teamLeaders = (staffData ?? []) as Profile[];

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
        <div>
          <h1 className="text-2xl font-extrabold text-primary">
            View &amp; Review Citizen Reports
          </h1>
          <p className="mt-1 text-xs text-muted">
            Accept verified reports to immediately notify an assigned
            Maintenance Team Leader, or decline with a documented reason.
          </p>
        </div>

        <AdminReportReviewList reports={reports} teamLeaders={teamLeaders} />
      </div>
    </AppShell>
  );
}
