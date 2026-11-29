import Link from "next/link";
import { CheckCircle2, ArrowRight, ShieldCheck, BadgeCheck } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { InfrastructureReport } from "@/lib/types";
import { CommunityFeedList } from "@/components/CommunityFeedList";

export const dynamic = "force-dynamic";

export default async function CommunityFeedPage() {
  let resolvedPosts: InfrastructureReport[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("infrastructure_reports")
      .select(
        `
        id,
        reporter_id,
        location,
        description,
        suggested_category,
        suggested_priority,
        ai_reason,
        ai_status,
        verified_category,
        verified_priority,
        status,
        created_at,
        updated_at,
        resolved_at,
        image_url,
        assignments:maintenance_assignments(
          id,
          report_id,
          assigned_to,
          assigned_by,
          assigned_at,
          completion_notes,
          completion_image_url
        )
      `
      )
      .eq("status", "Resolved")
      .order("resolved_at", { ascending: false, nullsFirst: false });

    resolvedPosts = (data ?? []) as InfrastructureReport[];
  }

  return (
    <div className="bg-app text-primary py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Bento Hero Banner matching Landing Page & Workspaces */}
        <div className="grid gap-4 md:grid-cols-12 items-stretch">
          <div className="md:col-span-8 relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#B91C1C] via-[#DC2626] to-[#991B1B] p-6 sm:p-8 text-white shadow-lg">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full bg-white/10 blur-3xl"
            />
            <div className="relative space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-[11px] font-bold backdrop-blur-sm">
                <BadgeCheck className="h-3.5 w-3.5 text-[#9BF4B8]" />
                Public Transparency Feed · Panabo City
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Completed Maintenance Works
              </h1>
              <p className="text-xs sm:text-sm text-red-50/90 leading-relaxed max-w-xl">
                Browse verified before-and-after infrastructure repairs
                completed by the Panabo City Maintenance Team. Resident personal
                identities stay private in compliance with RA 10173.
              </p>
            </div>
          </div>

          <div className="md:col-span-4 rounded-[28px] border border-theme bg-card p-6 text-primary shadow-sm flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DC2626] text-white shadow-sm">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DC2626]/10 px-2.5 py-1 text-[10px] font-extrabold text-[#DC2626]">
                <CheckCircle2 className="h-3 w-3" />
                Live Proof
              </span>
            </div>
            <div>
              <p className="text-3xl font-extrabold tracking-tight text-primary">
                {resolvedPosts.length}
              </p>
              <p className="text-sm font-extrabold text-primary">
                Verified Completed{" "}
                {resolvedPosts.length === 1 ? "Repair" : "Repairs"}
              </p>
              <Link
                href="/register"
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] transition"
              >
                Report a New Issue
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Facebook-style FYP Stream */}
        <CommunityFeedList posts={resolvedPosts} />
      </div>
    </div>
  );
}
