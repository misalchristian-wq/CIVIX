import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/AppShell";
import { EmergencyNotice } from "@/components/EmergencyNotice";
import { ReportForm } from "@/components/ReportForm";
import { Sparkles, ShieldCheck, Clock } from "lucide-react";

export default async function ReportIssuePage() {
  const { userId, profile } = await requireProfile(["Resident"]);
  const supabase = await createClient();
  const { data } = await supabase
    .from("infrastructure_reports")
    .select("status")
    .eq("reporter_id", userId);

  const list = data ?? [];
  const openCount = list.filter(
    (r) => r.status !== "Resolved" && r.status !== "Declined"
  ).length;

  return (
    <AppShell profile={profile} openCount={openCount} totalCount={list.length}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-primary">
            Upload Infrastructure Report
          </h1>
          <p className="mt-1 text-xs text-muted">
            Capture or upload damage photos and submit details of damaged roads,
            streetlights, drainage, or public facilities.
          </p>
        </div>

        <EmergencyNotice />

        <div className="grid gap-6 xl:grid-cols-12 items-start">
          <div className="xl:col-span-8">
            <ReportForm />
          </div>

          <div className="xl:col-span-4 space-y-4">
            <div className="rounded-[24px] border border-theme bg-card p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A88BFF]/20 text-[#A88BFF]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-bold text-primary">
                  What happens next?
                </h2>
              </div>
              <ol className="space-y-3 text-xs text-muted">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9AD4FF] text-[10px] font-extrabold text-[#111216]">
                    1
                  </span>
                  <span>
                    Your report is saved immediately with status{" "}
                    <strong className="text-primary">Submitted</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F8EA78] text-[10px] font-extrabold text-[#111216]">
                    2
                  </span>
                  <span>
                    AI recommends a category and priority using only your
                    location and description.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9BF4B8] text-[10px] font-extrabold text-[#111216]">
                    3
                  </span>
                  <span>
                    A City Administrator verifies the classification and
                    dispatches a Maintenance Team Leader.
                  </span>
                </li>
              </ol>
            </div>

            <div className="rounded-[24px] border border-theme bg-card p-5 shadow-sm space-y-3 text-xs text-muted">
              <div className="flex items-center gap-2 text-primary font-bold">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                RA 10173 Privacy Protected
              </div>
              <p>
                Personal account details are never sent to the AI model. Only
                you and authorized city personnel can view your submission.
              </p>
              <div className="flex items-center gap-2 text-primary pt-1">
                <Clock className="h-3.5 w-3.5 text-amber-500" />
                <span>Target first status update: within 48 hours</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
