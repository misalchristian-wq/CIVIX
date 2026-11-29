import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { InfrastructureReport } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { CityMapPanel } from "@/components/CityMapPanel";

export default async function AdminMapPage() {
  const { profile } = await requireProfile(["Administrator"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("infrastructure_reports")
    .select(
      `
      *,
      reporter:profiles!infrastructure_reports_reporter_id_fkey(name),
      assignments:maintenance_assignments(
        id,
        completion_notes,
        completion_image_url
      )
    `
    )
    .order("created_at", { ascending: false });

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
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-primary">
            Reported Areas Map
          </h1>
          <p className="mt-1 text-xs text-muted">
            Interactive citywide map showing all reported infrastructure damage
            locations. Click any pin to inspect details.
          </p>
        </div>

        <CityMapPanel reports={reports} fullHeight />
      </div>
    </AppShell>
  );
}
