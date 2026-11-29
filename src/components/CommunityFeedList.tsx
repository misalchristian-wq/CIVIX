"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  MapPin,
  Clock,
  ThumbsUp,
  Share2,
  Wrench,
  Sparkles,
  BadgeCheck,
  X,
  PlusCircle,
} from "lucide-react";
import type { InfrastructureReport } from "@/lib/types";
import { ISSUE_CATEGORIES } from "@/lib/constants";
import { BeforeAfterSlider } from "./BeforeAfterSlider";

function formatDuration(createdAt: string, resolvedAt?: string | null): string {
  if (!resolvedAt) return "Verified Resolution";
  const diffHrs = Math.max(
    0.1,
    (new Date(resolvedAt).getTime() - new Date(createdAt).getTime()) /
      (1000 * 60 * 60)
  );
  if (diffHrs < 1) {
    return `Resolved in ${Math.max(1, Math.round(diffHrs * 60))} mins`;
  }
  if (diffHrs < 24) {
    return `Resolved in ${diffHrs.toFixed(1)} hrs`;
  }
  return `Resolved in ${(diffHrs / 24).toFixed(1)} days`;
}

export function CommunityFeedList({
  posts,
}: {
  posts: InfrastructureReport[];
}) {
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const filtered =
    categoryFilter === "All"
      ? posts
      : posts.filter(
          (p) => (p.verified_category ?? p.suggested_category) === categoryFilter
        );

  function toggleLike(id: string) {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleShare(id: string) {
    const url = `${window.location.origin}/feed#post-${id}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {["All", ...ISSUE_CATEGORIES].map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-4 py-2 text-xs font-bold border transition ${
                active
                  ? "bg-[#DC2626] text-white border-[#DC2626] shadow-sm"
                  : "bg-card text-muted border-theme hover:border-[#DC2626]/50 hover:text-primary"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Feed Column (Facebook-style centered FYP stream) */}
      {filtered.length === 0 ? (
        <div className="mx-auto max-w-2xl rounded-[26px] border border-theme bg-card p-12 text-center space-y-3 shadow-sm">
          <Wrench className="mx-auto h-9 w-9 text-[#DC2626]" />
          <h2 className="text-lg font-extrabold text-primary">
            No Completed Maintenance Posts Yet
          </h2>
          <p className="text-xs text-muted max-w-md mx-auto leading-relaxed">
            As soon as the Panabo City maintenance team completes a repair and
            marks it Resolved with proof photos, it will appear live here for
            public transparency.
          </p>
          <div className="pt-2">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#DC2626] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#B91C1C] transition"
            >
              <PlusCircle className="h-4 w-4" />
              Report an Infrastructure Issue
            </Link>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-6">
          {filtered.map((post, idx) => {
            const latestAssignment =
              post.assignments?.[post.assignments.length - 1];
            const category =
              post.verified_category ??
              post.suggested_category ??
              "General Maintenance";
            const beforeImg = post.image_url;
            const afterImg = latestAssignment?.completion_image_url;
            const isLiked = Boolean(likedIds[post.id]);
            const resolvedDate = post.resolved_at ?? post.updated_at;

            return (
              <article
                id={`post-${post.id}`}
                key={post.id}
                className="civix-fade-up overflow-hidden rounded-[26px] border border-theme bg-card shadow-sm"
                style={{ animationDelay: `${Math.min(idx, 5) * 70}ms` }}
              >
                {/* Post Header (Social Feed Style) */}
                <div className="p-5 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#B91C1C] to-[#DC2626] text-white font-extrabold text-sm shadow-sm">
                      CX
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-extrabold text-primary truncate">
                          CIVIX Panabo Maintenance Team
                        </h3>
                        <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(resolvedDate).toLocaleString("en-PH", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        <span>·</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          {formatDuration(post.created_at, post.resolved_at)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    Resolved
                  </span>
                </div>

                {/* Location & Caption */}
                <div className="px-5 pb-4 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#DC2626]/10 border border-[#DC2626]/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#DC2626]">
                      <Sparkles className="h-3 w-3" />
                      {category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                      <MapPin className="h-3.5 w-3.5 text-[#DC2626]" />
                      {post.location}
                    </span>
                  </div>

                  {latestAssignment?.completion_notes ? (
                    <p className="text-sm text-primary leading-relaxed">
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        Work Completed:
                      </strong>{" "}
                      {latestAssignment.completion_notes}
                    </p>
                  ) : (
                    <p className="text-sm text-primary leading-relaxed">
                      Reported infrastructure issue has been repaired and
                      verified by Panabo City maintenance personnel.
                    </p>
                  )}

                  <p className="rounded-xl bg-card-alt border border-theme px-3.5 py-2.5 text-xs text-muted">
                    <span className="font-bold text-primary">
                      Original Report:
                    </span>{" "}
                    {post.description}
                  </p>
                </div>

                {/* Before & After Photo Media Area (Interactive Slider when both exist) */}
                {beforeImg && afterImg ? (
                  <BeforeAfterSlider
                    beforeUrl={beforeImg}
                    afterUrl={afterImg}
                    location={post.location}
                    onOpenLightbox={(url) => setLightboxUrl(url)}
                  />
                ) : (beforeImg || afterImg) && (
                  <div className="grid grid-cols-1 border-y border-theme bg-card-alt">
                    {beforeImg && (
                      <button
                        type="button"
                        onClick={() => setLightboxUrl(beforeImg)}
                        className="group relative text-left overflow-hidden focus:outline-none"
                      >
                        <span className="absolute left-3 top-3 z-10 rounded-full bg-black/75 border border-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-red-200 backdrop-blur-sm">
                          Before · Reported
                        </span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={beforeImg}
                          alt={`Before repair at ${post.location}`}
                          className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </button>
                    )}

                    {afterImg && (
                      <button
                        type="button"
                        onClick={() => setLightboxUrl(afterImg)}
                        className="group relative text-left overflow-hidden focus:outline-none"
                      >
                        <span className="absolute left-3 top-3 z-10 rounded-full bg-emerald-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-md">
                          After · Proof of Completion
                        </span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={afterImg}
                          alt={`Completed repair proof at ${post.location}`}
                          className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </button>
                    )}
                  </div>
                )}

                {/* Social Action Footer */}
                <div className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleLike(post.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        isLiked
                          ? "civix-pop-burst bg-[#DC2626] text-white shadow-sm"
                          : "border border-theme bg-card-alt text-primary hover:border-[#DC2626]/50"
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      {isLiked ? "Appreciated (1)" : "Thank Crew"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShare(post.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-theme bg-card-alt px-3.5 py-2 text-xs font-bold text-primary hover:border-[#DC2626]/50 transition"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      {copiedId === post.id ? "Link Copied!" : "Share"}
                    </button>
                  </div>

                  <span className="text-[11px] font-mono text-muted">
                    CASE #{post.id.slice(0, 8).toUpperCase()}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full overflow-hidden rounded-3xl border border-white/15 bg-[#121318]"
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-white hover:bg-[#DC2626]"
              aria-label="Close photo"
            >
              <X className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxUrl}
              alt="Full size transparency proof"
              className="max-h-[84vh] w-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
