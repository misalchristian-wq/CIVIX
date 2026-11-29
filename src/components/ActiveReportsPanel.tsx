"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, SlidersHorizontal, MapPin } from "lucide-react";
import type { InfrastructureReport } from "@/lib/types";

const STATUS_PROGRESS: Record<string, number> = {
  Submitted: 20,
  "Under Review": 40,
  Assigned: 60,
  "In Progress": 80,
  Resolved: 100,
};

export function ActiveReportsPanel({
  reports,
  title = "Active reports",
}: {
  reports: InfrastructureReport[];
  title?: string;
}) {
  const [expandedId, setExpandedId] = useState<string>(reports[0]?.id ?? "");

  return (
    <div className="rounded-[26px] border border-theme bg-card p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-primary">{title}</h2>
        <Link
          href="/my-reports"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-theme bg-card-alt text-muted hover:text-primary transition"
          title="View all reports"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="space-y-3">
        {reports.length === 0 && (
          <div className="rounded-2xl border border-dashed border-theme bg-card-alt p-8 text-center text-xs text-muted">
            No infrastructure reports recorded yet.
          </div>
        )}
        {reports.slice(0, 4).map((report) => {
          const isOpen = expandedId === report.id;
          const progress = STATUS_PROGRESS[report.status] ?? 20;
          const activeTicks = Math.round((progress / 100) * 20);
          const priority = report.verified_priority ?? report.suggested_priority;
          const isHigh = priority === "High";
          const initials = (report.reporter?.name ?? "CR")
            .split(" ")
            .map((n) => n[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

          return (
            <div
              key={report.id}
              className="rounded-2xl border border-theme bg-card-alt p-3.5 transition-colors"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? "" : report.id)}
                className="w-full flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                      isHigh
                        ? "bg-[#DC2626]/15 text-[#DC2626]"
                        : "bg-[#9AD4FF]/40 text-[#111216]"
                    }`}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-xs font-bold text-primary">
                        {report.reporter?.name ?? "Resident"}
                      </p>
                      <span className="text-[10px] font-mono text-muted">
                        #{report.id.slice(0, 6)}
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted">
                      <MapPin className="h-3 w-3 shrink-0 text-muted" />
                      {report.location}
                    </p>
                  </div>
                </div>
                {isOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-muted" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
                )}
              </button>

              {isOpen && (
                <div className="mt-3.5 space-y-3">
                  <div className="rounded-xl border border-theme bg-card p-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted font-medium">
                        Resolution progress
                      </span>
                      <span
                        className={`font-bold ${
                          isHigh ? "text-[#DC2626]" : "text-emerald-600"
                        }`}
                      >
                        {report.status}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-end justify-between gap-3">
                      <div className="flex items-center gap-[3px] flex-1">
                        {Array.from({ length: 20 }).map((_, i) => (
                          <span
                            key={i}
                            className={`h-6 flex-1 rounded-full transition-colors ${
                              i < activeTicks
                                ? isHigh
                                  ? "bg-[#DC2626]"
                                  : "bg-emerald-500"
                                : "bg-input"
                            }`}
                          />
                        ))}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-lg font-extrabold text-primary">
                          {progress}%
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 text-[10px] text-muted">
                      Category:{" "}
                      <span className="font-semibold text-primary">
                        {report.verified_category ??
                          report.suggested_category ??
                          "Pending"}
                      </span>{" "}
                      · Priority:{" "}
                      <span className="font-semibold text-primary">
                        {priority ?? "Pending"}
                      </span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href={`/reports/${report.id}`}
                      className="rounded-xl border border-theme bg-card py-2 text-center text-xs font-bold text-primary hover:border-[#DC2626] transition"
                    >
                      Details
                    </Link>
                    <Link
                      href={`/reports/${report.id}`}
                      className="rounded-xl bg-[#A88BFF] py-2 text-center text-xs font-bold text-[#111216] hover:brightness-110 transition"
                    >
                      {report.verified_category ? "Track" : "Verify"}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
