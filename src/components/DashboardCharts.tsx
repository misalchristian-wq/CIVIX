"use client";

import type { InfrastructureReport } from "@/lib/types";
import { ISSUE_CATEGORIES } from "@/lib/constants";
import { AnimatedStatValue } from "./AnimatedStatValue";

interface StatusSlice {
  label: string;
  count: number;
  color: string;
}

export function StatusDonutChart({
  title,
  subtitle,
  slices,
}: {
  title: string;
  subtitle: string;
  slices: StatusSlice[];
}) {
  const total = slices.reduce((sum, s) => sum + s.count, 0);
  const resolvedCount =
    slices.find((s) => s.label === "Resolved")?.count ?? 0;
  const resolvedPct = total > 0 ? Math.round((resolvedCount / total) * 100) : 0;

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <div className="civix-fade-up rounded-[26px] border border-theme bg-card p-6 shadow-sm flex flex-col justify-between h-full">
      <div>
        <h2 className="text-sm font-bold text-primary">{title}</h2>
        <p className="text-xs text-muted">{subtitle}</p>
      </div>

      <div className="my-5 flex flex-col sm:flex-row items-center gap-6">
        {/* SVG Donut Ring */}
        <div className="relative h-36 w-36 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90">
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke="var(--civix-input)"
              strokeWidth="16"
            />
            {total > 0 &&
              slices
                .filter((s) => s.count > 0)
                .map((slice) => {
                  const segLength = (slice.count / total) * circumference;
                  const dashArray = `${segLength} ${circumference - segLength}`;
                  const dashOffset = -cumulativeOffset;
                  cumulativeOffset += segLength;
                  return (
                    <circle
                      key={slice.label}
                      cx="72"
                      cy="72"
                      r={radius}
                      fill="none"
                      stroke={slice.color}
                      strokeWidth="16"
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                      strokeLinecap="butt"
                      className="transition-all duration-700 ease-out"
                    />
                  );
                })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-extrabold text-primary">
              <AnimatedStatValue value={`${resolvedPct}%`} />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
              Resolved
            </span>
          </div>
        </div>

        {/* Clean Legend */}
        <div className="flex-1 w-full space-y-2">
          {slices.map((s) => {
            const pct = total > 0 ? Math.round((s.count / total) * 100) : 0;
            return (
              <div
                key={s.label}
                className="flex items-center justify-between text-xs"
              >
                <span className="flex items-center gap-2 font-medium text-primary">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.label}
                </span>
                <span className="font-bold text-muted">
                  {s.count}{" "}
                  <span className="font-normal text-[11px]">({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function WeeklyActivityChart({
  title,
  subtitle,
  dates,
}: {
  title: string;
  subtitle: string;
  dates: string[];
}) {
  // Build last 7 calendar days (Asia/Manila)
  const days: Array<{ key: string; label: string; count: number }> = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-PH", { weekday: "short" });
    days.push({ key, label, count: 0 });
  }

  for (const iso of dates) {
    const key = new Date(iso).toISOString().slice(0, 10);
    const slot = days.find((d) => d.key === key);
    if (slot) slot.count += 1;
  }

  const maxCount = Math.max(1, ...days.map((d) => d.count));

  return (
    <div
      className="civix-fade-up rounded-[26px] border border-theme bg-card p-6 shadow-sm flex flex-col justify-between h-full"
      style={{ animationDelay: "80ms" }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-primary">{title}</h2>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>
        <span className="rounded-full bg-[#9AD4FF]/35 px-2.5 py-0.5 text-[11px] font-bold text-primary">
          Last 7 Days
        </span>
      </div>

      <div className="mt-6 grid grid-cols-7 gap-2 sm:gap-3 items-end h-40 pt-4">
        {days.map((day, idx) => {
          const heightPct = Math.max(8, Math.round((day.count / maxCount) * 100));
          const isToday = idx === days.length - 1;
          return (
            <div
              key={day.key}
              className="flex flex-col items-center justify-end h-full gap-1.5"
            >
              <span className="text-[11px] font-bold text-primary">
                {day.count}
              </span>
              <div className="w-full max-w-[36px] flex-1 flex items-end rounded-t-xl bg-input overflow-hidden">
                <div
                  className={`civix-bar-grow w-full rounded-t-xl transition-all ${
                    isToday
                      ? "bg-gradient-to-t from-[#B91C1C] to-[#FF3B1D]"
                      : day.count > 0
                        ? "bg-gradient-to-t from-[#DC2626]/75 to-[#FF6B52]"
                        : "bg-transparent"
                  }`}
                  style={{
                    height: day.count > 0 ? `${heightPct}%` : "4px",
                    animationDelay: `${idx * 55}ms`,
                  }}
                />
              </div>
              <span
                className={`text-[10px] font-bold uppercase ${
                  isToday ? "text-[#DC2626]" : "text-muted"
                }`}
              >
                {day.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CategoryBreakdownCard({
  reports,
  title = "Category Distribution",
}: {
  reports: InfrastructureReport[];
  title?: string;
}) {
  const total = reports.length;
  const rows = ISSUE_CATEGORIES.map((category) => {
    const count = reports.filter(
      (r) => (r.verified_category ?? r.suggested_category) === category
    ).length;
    return {
      category,
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
    };
  });

  return (
    <div
      className="civix-fade-up rounded-[26px] border border-theme bg-card p-6 shadow-sm h-full"
      style={{ animationDelay: "160ms" }}
    >
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-sm font-bold text-primary">{title}</h2>
          <p className="text-xs text-muted">
            Breakdown across the 5 civic infrastructure categories
          </p>
        </div>
        <span className="rounded-full bg-[#DC2626]/10 px-3 py-1 text-xs font-bold text-[#DC2626]">
          {total} Total
        </span>
      </div>

      <div className="space-y-3.5">
        {rows.map((item, idx) => (
          <div key={item.category}>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-primary">{item.category}</span>
              <span className="text-muted">
                {item.count} ({item.pct}%)
              </span>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-input">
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
  );
}
