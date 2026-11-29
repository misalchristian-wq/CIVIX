import { Users, Wrench, CheckCircle2 } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { MaintenanceAssignment, Profile } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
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
        .select("*, report:infrastructure_reports(status)"),
      supabase.from("infrastructure_reports").select("status"),
    ]);

  const allUsers = (usersData ?? []) as Profile[];
  const assignments = (assignData ?? []) as MaintenanceAssignment[];
  const allReports = reportsData ?? [];

  const teamLeaders = allUsers.filter(
    (u) => u.role === "Maintenance Personnel"
  );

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
        <div>
          <h1 className="text-2xl font-extrabold text-primary">
            Maintenance Team Leaders
          </h1>
          <p className="mt-1 text-xs text-muted">
            View available Maintenance Team Leaders, active field workload, and
            manage authorized user roles.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {teamLeaders.map((leader) => {
            const leaderTasks = assignments.filter(
              (a) => a.assigned_to === leader.user_id
            );
            const activeTasks = leaderTasks.filter(
              (a) => a.report?.status !== "Resolved"
            ).length;
            const completedTasks = leaderTasks.filter(
              (a) => a.report?.status === "Resolved"
            ).length;
            const isAvailable = activeTasks < 3;

            return (
              <div
                key={leader.user_id}
                className="rounded-[24px] border border-theme bg-card p-5 shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#9BF4B8] text-sm font-extrabold text-[#111216]">
                      {leader.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-primary">
                        {leader.name}
                      </p>
                      <p className="text-xs text-muted">
                        Maintenance Team Leader
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                      isAvailable
                        ? "bg-emerald-500/15 text-emerald-600"
                        : "bg-amber-500/15 text-amber-600"
                    }`}
                  >
                    {isAvailable ? "Available" : "Busy"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-card-alt border border-theme p-3">
                    <p className="text-[10px] font-bold uppercase text-muted flex items-center gap-1">
                      <Wrench className="h-3 w-3 text-[#DC2626]" />
                      Active Tasks
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-primary">
                      {activeTasks}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-card-alt border border-theme p-3">
                    <p className="text-[10px] font-bold uppercase text-muted flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      Completed
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-emerald-600">
                      {completedTasks}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}

          {teamLeaders.length === 0 && (
            <div className="col-span-full rounded-[24px] border border-dashed border-theme bg-card p-10 text-center">
              <Users className="mx-auto h-8 w-8 text-muted" />
              <p className="mt-2 text-sm font-bold text-primary">
                No Maintenance Team Leaders yet
              </p>
              <p className="text-xs text-muted">
                Promote a registered account below to Maintenance Personnel.
              </p>
            </div>
          )}
        </div>

        <AdminUserManager users={allUsers} currentAdminId={userId} />
      </div>
    </AppShell>
  );
}
