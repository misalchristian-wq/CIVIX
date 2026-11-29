import {
  BarChart3,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  MapPin,
  Timer,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { InfrastructureReport } from "@/lib/types";
import { ISSUE_CATEGORIES } from "@/lib/constants";
import { AppShell } from "@/components/AppShell";
import { BentoStatCard } from "@/components/BentoStatCard";

export default async function AnalyticsPage() {
  const { profile } = await requireProfile(["Administrator"]);
  const supabase = await createClient();

  const [{ data }, { data: historyRows }] = await Promise.all([
    supabase
      .from("infrastructure_reports")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("status_history")
      .select("report_id, new_status, changed_at")
      .neq("new_status", "Submitted")
      .order("changed_at", { ascending: true }),
  ]);

  const reports = (data ?? []) as InfrastructureReport[];
  const total = reports.length;
  const resolved = reports.filter((r) => r.status === "Resolved");
  const pending = reports.filter(
    (r) => r.status !== "Resolved" && r.status !== "Declined"
  ).length;

  // Objective 3: % of submitted reports receiving a status update within 48 hours
  const firstUpdateByReport = new Map<string, string>();
  for (const h of historyRows ?? []) {
    if (!firstUpdateByReport.has(h.report_id)) {
      firstUpdateByReport.set(h.report_id, h.changed_at);
    }
  }
  const updatedWithin48h = reports.filter((r) => {
    const firstUpdate = firstUpdateByReport.get(r.id);
    if (!firstUpdate) return false;
    const diffHours =
      (new Date(firstUpdate).getTime() - new Date(r.created_at).getTime()) /
      (1000 * 60 * 60);
    return diffHours >= 0 && diffHours <= 48;
  }).length;
  const within48hPct =
    total > 0 ? `${Math.round((updatedWithin48h / total) * 100)}%` : "—";

  // Average recorded resolution time
  const resolutionHours = resolved
    .filter((r) => r.resolved_at)
    .map((r) => {
      const start = new Date(r.created_at).getTime();
      const end = new Date(r.resolved_at!).getTime();
      return Math.max(0, (end - start) / (1000 * 60 * 60));
    });
  const avgResolutionHours =
    resolutionHours.length > 0
      ? `${(
          resolutionHours.reduce((acc, h) => acc + h, 0) /
          resolutionHours.length
        ).toFixed(1)}h`
      : "—";

  // Objective 2: AI–Administrator Category Agreement %
  const verifiedWithAi = reports.filter(
    (r) => r.suggested_category && r.verified_category
  );
  const agreedCount = verifiedWithAi.filter(
    (r) => r.suggested_category === r.verified_category
  ).length;
  const aiAgreementPct =
    verifiedWithAi.length > 0
      ? `${Math.round((agreedCount / verifiedWithAi.length) * 100)}%`
      : "—";

  const categoryCounts = ISSUE_CATEGORIES.map((category) => {
    const count = reports.filter(
      (r) => (r.verified_category ?? r.suggested_category) === category
    ).length;
    return {
      category,
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
    };
  });

  const locationMap = new Map<string, number>();
  for (const r of reports) {
    const key = r.location.trim();
    locationMap.set(key, (locationMap.get(key) ?? 0) + 1);
  }
  const topLocations = Array.from(locationMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  return (
    <AppShell profile={profile} openCount={pending} totalCount={total}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-primary">
            Reports &amp; City Analytics
          </h1>
          <p className="text-xs text-muted">
            Live reporting metrics, category distribution, location counts,
            resolution times, and pilot objective indicators.
          </p>
        </div>

        {/* Uniform Red & White KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <BentoStatCard
            title="Total submitted"
            value={total}
            subtitle={`${pending} pending · ${resolved.length} resolved`}
            href="/admin/reports"
            tone="red"
            icon={BarChart3}
          />
          <BentoStatCard
            title="Avg resolution"
            value={avgResolutionHours}
            subtitle={`${resolved.length} completed repairs`}
            href="/admin/reports"
            tone="white"
            icon={Clock}
          />
          <BentoStatCard
            title="AI agreement"
            value={aiAgreementPct}
            subtitle={`Target ≥85% (${agreedCount}/${verifiedWithAi.length})`}
            href="/admin/reports"
            tone="white"
            icon={Sparkles}
          />
          <BentoStatCard
            title="48h update rate"
            value={within48hPct}
            subtitle={`Target ≥95% (${updatedWithin48h}/${total})`}
            href="/admin/reports"
            tone="white"
            icon={Timer}
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="civix-fade-up rounded-[26px] border border-theme bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-primary">
                Distribution by Category
              </h2>
              <span className="rounded-full bg-[#DC2626]/10 px-3 py-1 text-xs font-bold text-[#DC2626]">
                {total} Total
              </span>
            </div>
            <div className="space-y-4">
              {categoryCounts.map((item, idx) => (
                <div key={item.category}>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-primary">{item.category}</span>
                    <span className="text-muted">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-input">
                    <div
                      className="civix-width-grow h-full rounded-full bg-gradient-to-r from-[#DC2626] to-[#FF6B52]"
                      style={{
                        width: `${item.pct}%`,
                        animationDelay: `${idx * 70}ms`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="civix-fade-up rounded-[26px] border border-theme bg-card p-6 shadow-sm"
            style={{ animationDelay: "80ms" }}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-primary flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#DC2626]" />
                Report Counts by Location
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-card-alt border border-theme px-2.5 py-1 text-[11px] font-bold text-muted">
                <AlertTriangle className="h-3 w-3 text-[#DC2626]" />
                {pending} Open
              </span>
            </div>
            {topLocations.length === 0 ? (
              <p className="text-xs text-muted">No locations recorded yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--civix-border)]">
                {topLocations.map(([loc, count]) => (
                  <li
                    key={loc}
                    className="flex items-center justify-between py-3 text-xs"
                  >
                    <span className="font-medium text-primary truncate pr-4">
                      {loc}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#DC2626]/10 border border-[#DC2626]/20 px-3 py-1 text-[11px] font-bold text-[#DC2626]">
                      {count} {count === 1 ? "report" : "reports"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <p className="text-[11px] text-muted flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          Analytics reflect reports recorded within CIVIX and do not represent a
          complete inventory of citywide infrastructure conditions.
        </p>
      </div>
    </AppShell>
  );
}
