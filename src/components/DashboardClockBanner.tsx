"use client";

import { useEffect, useState } from "react";
import { Clock, MapPin } from "lucide-react";

export function DashboardClockBanner({
  title,
  subtitle,
  roleLabel,
  actions,
}: {
  title: string;
  subtitle: string;
  roleLabel: string;
  actions?: React.ReactNode;
}) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const dateText = now
    ? now.toLocaleDateString("en-PH", {
        timeZone: "Asia/Manila",
        weekday: "long",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Loading date...";

  const timeText = now
    ? now.toLocaleTimeString("en-PH", {
        timeZone: "Asia/Manila",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "--:--:--";

  return (
    <div className="rounded-[26px] border border-theme bg-card p-5 sm:p-6 shadow-sm flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626]/10 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#DC2626]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626] animate-pulse" />
            {roleLabel}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-theme bg-card-alt px-3 py-0.5 text-[11px] font-semibold text-muted max-w-full">
            <MapPin className="h-3 w-3 shrink-0 text-[#DC2626]" />
            <span className="truncate">
              Panabo City, Davao del Norte (HQ: Panabo City Hall)
            </span>
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold text-primary break-words">
          {title}
        </h1>
        <p className="text-xs text-muted leading-relaxed">{subtitle}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0">
        {/* Live PHT Clock Pill */}
        <div className="flex w-full sm:w-auto items-center gap-3 rounded-2xl border border-theme bg-card-alt px-4 py-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DC2626]/10 text-[#DC2626]">
            <Clock className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-extrabold font-mono text-primary">
              {timeText}
            </p>
            <p className="text-[11px] font-medium text-muted">{dateText}</p>
          </div>
        </div>

        {actions}
      </div>
    </div>
  );
}
