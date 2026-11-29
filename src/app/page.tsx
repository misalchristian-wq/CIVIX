import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Layers,
  Lock,
  MapPin,
  Navigation,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { getSessionProfile, getHomePathForRole } from "@/lib/auth";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { InfrastructureReport } from "@/lib/types";
import { EmergencyNotice } from "@/components/EmergencyNotice";

export const dynamic = "force-dynamic";

const HERO_SECTORS = [
  {
    src: "/images/panel-road.jpg",
    title: "Road & Sidewalk",
    subtitle: "Potholes, cracks & curbs",
    tag: "01",
    badgeColor: "bg-[#DC2626] text-white",
  },
  {
    src: "/images/panel-lighting.jpg",
    title: "Street Lighting",
    subtitle: "Outages & damaged poles",
    tag: "02",
    badgeColor: "bg-white/95 text-[#111216]",
  },
  {
    src: "/images/panel-dispatch.jpg",
    title: "Command Dispatch",
    subtitle: "Panabo City Hall routing",
    tag: "03",
    badgeColor: "bg-[#DC2626] text-white",
  },
  {
    src: "/images/panel-drainage.jpg",
    title: "Drainage Control",
    subtitle: "Clogged canals & flooding",
    tag: "04",
    badgeColor: "bg-white/95 text-[#111216]",
  },
  {
    src: "/images/panel-facilities.jpg",
    title: "Public Facilities",
    subtitle: "Civic halls, parks & gyms",
    tag: "05",
    badgeColor: "bg-[#DC2626] text-white",
  },
];

const LIFECYCLE_STAGES = [
  {
    step: "01",
    title: "Submitted",
    detail:
      "Resident pins the exact Panabo City location, uploads damage photo evidence, and submits in seconds.",
    chipClass: "bg-[#DC2626] text-white",
  },
  {
    step: "02",
    title: "AI Triage & Admin Review",
    detail:
      "Gemini multimodal vision recommends category and priority, while City Administrators hold final verification authority.",
    chipClass: "bg-[#DC2626]/10 text-[#DC2626] border border-[#DC2626]/25",
  },
  {
    step: "03",
    title: "Dispatched to Team Leader",
    detail:
      "Verified reports are assigned to available Maintenance Personnel with instant dashboard notifications.",
    chipClass: "bg-[#DC2626] text-white",
  },
  {
    step: "04",
    title: "In Progress & Routed",
    detail:
      "Field crews generate the shortest driving route from Panabo City Hall HQ and log live on-site repair status.",
    chipClass: "bg-[#DC2626]/10 text-[#DC2626] border border-[#DC2626]/25",
  },
  {
    step: "05",
    title: "Resolved with Proof",
    detail:
      "Maintenance uploads completion proof photos and notes, notifying the resident and publishing to the Completed Feed.",
    chipClass: "bg-[#DC2626] text-white",
  },
];

export default async function HomePage() {
  const session = await getSessionProfile();
  const dashboardHref = session.profile
    ? getHomePathForRole(session.profile.role)
    : "/register";

  let recentResolved: InfrastructureReport[] = [];
  let resolvedCount = 0;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [{ data: resolvedRows }, { count }] = await Promise.all([
      supabase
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
        .order("resolved_at", { ascending: false, nullsFirst: false })
        .limit(3),
      supabase
        .from("infrastructure_reports")
        .select("id", { count: "exact", head: true })
        .eq("status", "Resolved"),
    ]);

    recentResolved = (resolvedRows ?? []) as InfrastructureReport[];
    resolvedCount = count ?? recentResolved.length;
  }

  return (
    <div className="bg-app text-primary">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* Supabase Setup Notice (only if env vars missing) */}
        {!session.configured && (
          <div className="rounded-[22px] border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-primary">
            <p className="font-bold flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Supabase Setup Pending
            </p>
            <p className="mt-1 text-muted">
              Copy <code className="rounded bg-card-alt px-1.5 py-0.5">.env.example</code>{" "}
              to <code className="rounded bg-card-alt px-1.5 py-0.5">.env.local</code>{" "}
              and run{" "}
              <code className="rounded bg-card-alt px-1.5 py-0.5">
                supabase/schema.sql
              </code>{" "}
              in Supabase SQL Editor to activate live authentication &amp; database.
            </p>
          </div>
        )}

        {/* ================================================================
            SECTION 1 — MIXED BENTO HERO (Crimson Banner + 2x2 Pastel Tiles)
            ================================================================ */}
        <section className="grid gap-5 lg:grid-cols-12 items-stretch">
          {/* Left: Signature Crimson Gradient Hero Bento Card (Option 2) */}
          <div className="civix-fade-up lg:col-span-7 relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#B91C1C] via-[#DC2626] to-[#991B1B] p-7 sm:p-10 text-white shadow-lg flex flex-col justify-between">
            {/* Soft ambient orbs matching /login & /register */}
            <div
              aria-hidden="true"
              className="civix-float-slow pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="civix-float-slow pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-black/25 blur-3xl"
              style={{ animationDelay: "1.8s" }}
            />

            <div className="relative space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/20 px-3.5 py-1.5 text-[11px] font-bold backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-[#9BF4B8] animate-pulse" />
                Panabo City Hall Dispatch · AI-Assisted Civic Triage
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.12]">
                Report City Hazards Fast.
                <br />
                Track Every Repair.
              </h1>

              <p className="max-w-xl text-sm text-red-50/90 leading-relaxed">
                Report damaged roads, malfunctioning streetlights, clogged
                drainage, and public facilities across Panabo City. Gemini AI
                assists classification while authorized City Administrators
                verify and dispatch maintenance crews with photo proof.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {session.profile ? (
                  <>
                    <Link
                      href={dashboardHref}
                      className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-xs sm:text-sm font-extrabold text-[#B91C1C] shadow-md hover:bg-red-50 transition"
                    >
                      Open {session.profile.role} Workspace
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/feed"
                      className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-3 text-xs sm:text-sm font-bold text-white backdrop-blur-sm hover:bg-white/20 transition"
                    >
                      View Completed Feed
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/register"
                      className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-xs sm:text-sm font-extrabold text-[#B91C1C] shadow-md hover:bg-red-50 transition"
                    >
                      Report an Issue
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/feed"
                      className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-3 text-xs sm:text-sm font-bold text-white backdrop-blur-sm hover:bg-white/20 transition"
                    >
                      View Completed Feed
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Bottom Compact Trust Strip inside Hero */}
            <div className="relative mt-8 pt-5 border-t border-white/15 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold text-red-100">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#F8EA78]" />
                Panabo City Hall HQ
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#9AD4FF]" />
                Human-Verified AI
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#9BF4B8]" />
                RA 10173 Privacy Aligned
              </span>
            </div>
          </div>

          {/* Right: 2x2 Uniform Red & White Bento Tiles */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Tile 1: Crisp White */}
            <a
              href="#sectors"
              className="civix-fade-up group rounded-[26px] border border-theme bg-card p-5 text-primary shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#DC2626]/50 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DC2626] text-white shadow-sm">
                  <Layers className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold text-muted">
                  Civic Coverage
                </span>
              </div>
              <div className="mt-5">
                <p className="text-3xl font-extrabold tracking-tight text-primary">
                  5
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-primary">
                  Core Sectors
                </p>
                <p className="mt-1 text-xs font-medium text-muted leading-snug">
                  Roads, lighting, drainage, facilities &amp; city dispatch.
                </p>
              </div>
            </a>

            {/* Tile 2: Crisp White */}
            <a
              href="#workflow"
              className="civix-fade-up group rounded-[26px] border border-theme bg-card p-5 text-primary shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#DC2626]/50 flex flex-col justify-between"
              style={{ animationDelay: "60ms" }}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DC2626] text-white shadow-sm">
                  <Sparkles className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold text-muted">
                  Smart Triage
                </span>
              </div>
              <div className="mt-5">
                <p className="text-xl font-extrabold tracking-tight text-primary">
                  AI + Admin
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-primary">
                  Verified Review
                </p>
                <p className="mt-1 text-xs font-medium text-muted leading-snug">
                  Photo vision triage with mandatory human approval.
                </p>
              </div>
            </a>

            {/* Tile 3: Bold CIVIX Red — Live Resolved Count linking to /feed */}
            <Link
              href="/feed"
              className="civix-fade-up group rounded-[26px] bg-gradient-to-br from-[#B91C1C] via-[#DC2626] to-[#991B1B] p-5 text-white shadow-md shadow-red-600/15 transition-all duration-300 hover:-translate-y-0.5 flex flex-col justify-between"
              style={{ animationDelay: "120ms" }}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 border border-white/20 text-white">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold text-red-100">
                  Live Transparency
                </span>
              </div>
              <div className="mt-5">
                <p className="text-3xl font-extrabold tracking-tight text-white">
                  {resolvedCount}
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-white">
                  Completed {resolvedCount === 1 ? "Work" : "Works"}
                </p>
                <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-extrabold text-red-50 group-hover:translate-x-0.5 transition-transform">
                  Browse live feed <ArrowRight className="h-3.5 w-3.5" />
                </p>
              </div>
            </Link>

            {/* Tile 4: Crisp White */}
            <a
              href="#safeguards"
              className="civix-fade-up group rounded-[26px] border border-theme bg-card p-5 text-primary shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#DC2626]/50 flex flex-col justify-between"
              style={{ animationDelay: "180ms" }}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DC2626] text-white shadow-sm">
                  <Navigation className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold text-muted">
                  Field Routing
                </span>
              </div>
              <div className="mt-5">
                <p className="text-xl font-extrabold tracking-tight text-primary">
                  Shortest Path
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-primary">
                  Panabo City Hall
                </p>
                <p className="mt-1 text-xs font-medium text-muted leading-snug">
                  Live Mapbox turn-by-turn dispatch to pinned sites.
                </p>
              </div>
            </a>
          </div>
        </section>

        {/* ================================================================
            SECTION 2 — LIVE COMPLETED WORKS PREVIEW BAND (Option 3)
            ================================================================ */}
        <section
          className="civix-fade-up rounded-[28px] border border-theme bg-card p-6 sm:p-8 shadow-sm"
          style={{ animationDelay: "100ms" }}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <BadgeCheck className="h-3.5 w-3.5" />
                Live Public Transparency Feed
              </span>
              <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-primary">
                Recent Completed Repairs
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-muted max-w-2xl">
                Verified before-and-after maintenance work completed across
                Panabo City. Resident personal details stay private under RA
                10173.
              </p>
            </div>

            <Link
              href="/feed"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#DC2626] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#B91C1C] transition shrink-0"
            >
              See All Completed Works
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {recentResolved.length === 0 ? (
            <div className="mt-6 rounded-[22px] border border-theme bg-card-alt p-8 text-center">
              <Wrench className="mx-auto h-8 w-8 text-[#DC2626]" />
              <p className="mt-3 text-sm font-bold text-primary">
                Completed maintenance repairs will appear here automatically
              </p>
              <p className="mt-1 text-xs text-muted max-w-md mx-auto">
                Once our maintenance team marks a dispatched repair as Resolved
                with proof photos, it is published immediately to the public
                feed for community transparency.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {recentResolved.map((post) => {
                const latestAssignment =
                  post.assignments?.[post.assignments.length - 1];
                const category =
                  post.verified_category ??
                  post.suggested_category ??
                  "General Maintenance";
                const proofImg =
                  latestAssignment?.completion_image_url ?? post.image_url;
                const hasAfterProof = Boolean(
                  latestAssignment?.completion_image_url
                );
                const resolvedDate = post.resolved_at ?? post.updated_at;

                return (
                  <Link
                    key={post.id}
                    href={`/feed#post-${post.id}`}
                    className="group overflow-hidden rounded-[22px] border border-theme bg-card-alt hover:border-[#DC2626]/50 transition-all hover:-translate-y-0.5 flex flex-col"
                  >
                    {/* Preview Image */}
                    <div className="relative h-44 w-full overflow-hidden bg-input">
                      {proofImg ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={proofImg}
                          alt={`Completed repair at ${post.location}`}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted">
                          <CheckCircle2 className="h-10 w-10 text-emerald-500/60" />
                        </div>
                      )}
                      <span
                        className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-sm ${
                          hasAfterProof
                            ? "bg-emerald-600 text-white"
                            : "bg-black/75 text-white backdrop-blur-sm"
                        }`}
                      >
                        {hasAfterProof
                          ? "After · Proof Photo"
                          : "Resolved Repair"}
                      </span>
                    </div>

                    {/* Card Details */}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center rounded-full bg-[#DC2626]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#DC2626]">
                            {category}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted">
                            <Clock className="h-3 w-3" />
                            {new Date(resolvedDate).toLocaleDateString(
                              "en-PH",
                              {
                                month: "short",
                                day: "numeric",
                              }
                            )}
                          </span>
                        </div>

                        <p className="text-xs font-bold text-primary line-clamp-1 flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                          <span className="truncate">{post.location}</span>
                        </p>

                        <p className="text-xs text-muted line-clamp-2 leading-relaxed">
                          {latestAssignment?.completion_notes ??
                            post.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-theme flex items-center justify-between text-[11px] font-bold">
                        <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verified Resolved
                        </span>
                        <span className="text-[#DC2626] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                          View Post <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* ================================================================
            SECTION 3 — 5-SECTOR ROUNDED PHOTO BENTO SHOWCASE (Option 1)
            ================================================================ */}
        <section id="sectors" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="inline-flex items-center rounded-full bg-[#DC2626]/10 px-3 py-1 text-[11px] font-bold text-[#DC2626]">
                Covered Civic Infrastructure
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-primary">
                Five Priority Municipal Sectors
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-muted max-w-md">
              Every resident report is triaged into official city maintenance
              categories for rapid verification and field dispatch.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {HERO_SECTORS.map((sector, idx) => (
              <div
                key={sector.title}
                className={`group relative aspect-[3/4] overflow-hidden rounded-[24px] border border-theme bg-card shadow-sm ${
                  idx === 4 ? "col-span-2 sm:col-span-1" : ""
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sector.src}
                  alt={sector.title}
                  className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/15" />

                <div className="absolute left-3.5 top-3.5">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold shadow-sm ${sector.badgeColor}`}
                  >
                    Sector {sector.tag}
                  </span>
                </div>

                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="text-sm font-extrabold leading-tight">
                    {sector.title}
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-200/90">
                    {sector.subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Non-Emergency Notice */}
        <EmergencyNotice />

        {/* ================================================================
            SECTION 4 — 5-STAGE LIFECYCLE & RA 10173 SAFEGUARDS BENTO GRID
            ================================================================ */}
        <section
          id="workflow"
          className="grid gap-6 lg:grid-cols-12 items-start"
        >
          {/* Left: 5-Stage Lifecycle Bento Card */}
          <div className="lg:col-span-7 rounded-[28px] border border-theme bg-card p-6 sm:p-8 shadow-sm">
            <span className="inline-flex items-center rounded-full bg-[#DC2626]/10 px-3 py-1 text-[11px] font-bold text-[#DC2626]">
              Structured Resolution Workflow
            </span>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-primary">
              5-Stage Resolution Lifecycle
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-muted">
              Complete end-to-end accountability from the moment a resident
              submits a photo to verified completion.
            </p>

            <div className="mt-6 space-y-3">
              {LIFECYCLE_STAGES.map((item) => (
                <div
                  key={item.step}
                  className="flex items-start gap-3.5 rounded-2xl border border-theme bg-card-alt p-4"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${item.chipClass}`}
                  >
                    {item.step}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-primary">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: RA 10173 Privacy & AI Safeguards Bento Card */}
          <div
            id="safeguards"
            className="lg:col-span-5 rounded-[28px] border border-theme bg-card p-6 sm:p-8 shadow-sm space-y-5"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Privacy &amp; AI Safeguards
              </span>
              <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-primary">
                Accountability &amp; RA 10173 Compliance
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-muted">
                Designed with human-in-the-loop governance and strict data
                protection from day one.
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  title: "Zero Personal Data to AI",
                  desc: "Only location, description, and damage photo are analyzed for triage — never resident names or emails.",
                },
                {
                  title: "Mandatory Human Verification",
                  desc: "AI recommendations stay preliminary. Only authorized City Administrators approve, decline, or assign crews.",
                },
                {
                  title: "Row Level Security (RLS)",
                  desc: "Residents view only their own private reports; maintenance teams view only their assigned dispatches.",
                },
                {
                  title: "Graceful AI Fallback",
                  desc: "If the AI service is ever unavailable, reports still save cleanly and route to manual admin verification.",
                },
              ].map((rule) => (
                <div
                  key={rule.title}
                  className="rounded-2xl border border-theme bg-card-alt p-4"
                >
                  <p className="text-xs font-extrabold text-primary flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
                    {rule.title}
                  </p>
                  <p className="mt-1 text-xs text-muted leading-relaxed">
                    {rule.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
