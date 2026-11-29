import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { MaintenanceAssignment } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { MaintenanceRouteBoard } from "@/components/MaintenanceRouteBoard";

export default async function MaintenanceReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ selected?: string }>;
}) {
  const { userId, profile } = await requireProfile(["Maintenance Personnel"]);
  const { selected } = await searchParams;
  const supabase = await createClient();

  const { data } = await supabase
    .from("maintenance_assignments")
    .select(
      `
      *,
      report:infrastructure_reports(*)
    `
    )
    .eq("assigned_to", userId)
    .order("assigned_at", { ascending: false });

  const assignments = (data ?? []) as MaintenanceAssignment[];

  return (
    <AppShell
      profile={profile}
      openCount={
        assignments.filter((a) => a.report?.status !== "Resolved").length
      }
      totalCount={assignments.length}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-primary">
            Assigned Reports &amp; Mapbox Shortest Route
          </h1>
          <p className="mt-1 text-xs text-muted">
            Tap any assigned report to view the shortest possible route on the
            map and update maintenance progress.
          </p>
        </div>

        <MaintenanceRouteBoard
          assignments={assignments}
          initialSelectedId={selected}
        />
      </div>
    </AppShell>
  );
}
