import Link from "next/link";
import { MapPin, Calendar, ArrowRight, Sparkles, CheckCircle } from "lucide-react";
import type { InfrastructureReport } from "@/lib/types";
import { PriorityBadge, StatusBadge } from "./StatusBadge";

export function ReportCard({ report }: { report: InfrastructureReport }) {
  const displayCategory =
    report.verified_category ?? report.suggested_category ?? "Pending Classification";
  const displayPriority = report.verified_priority ?? report.suggested_priority;
  const isVerified = Boolean(report.verified_category && report.verified_priority);

  return (
    <Link
      href={`/reports/${report.id}`}
      className="group block rounded-[22px] border border-theme bg-card p-5 shadow-sm hover:border-[#DC2626]/60 hover:shadow-md transition-all"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={report.status} />
          <PriorityBadge priority={displayPriority} isSuggested={!isVerified} />
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted">
          <Calendar className="h-3.5 w-3.5" />
          {new Date(report.created_at).toLocaleDateString("en-PH", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </span>
      </div>

      <div className="mt-4 flex items-start gap-2.5">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
        <h3 className="text-sm font-bold text-primary group-hover:text-[#DC2626] transition-colors">
          {report.location}
        </h3>
      </div>

      <p className="mt-2 line-clamp-2 text-xs sm:text-sm text-muted leading-relaxed">
        {report.description}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-theme pt-3.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold">
          {isVerified ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-600">
              <CheckCircle className="h-3.5 w-3.5" />
              Verified · {displayCategory}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#DC2626]">
              <Sparkles className="h-3.5 w-3.5" />
              {report.suggested_category
                ? `AI · ${report.suggested_category}`
                : "Manual Review Queued"}
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-muted group-hover:text-[#DC2626] transition-colors">
          Inspect
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
        </span>
      </div>
    </Link>
  );
}
