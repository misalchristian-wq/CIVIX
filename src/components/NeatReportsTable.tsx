"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  ArrowRight,
  Image as ImageIcon,
  Search,
  X,
  RotateCcw,
} from "lucide-react";
import type { InfrastructureReport } from "@/lib/types";
import {
  ISSUE_CATEGORIES,
  PRIORITY_LEVELS,
  REPORT_STATUSES,
} from "@/lib/constants";
import { PriorityBadge, StatusBadge } from "./StatusBadge";

export interface NeatReportRow {
  id: string;
  report: InfrastructureReport;
  actionHref: string;
  actionLabel: string;
  dateIso: string;
  dateLabel?: string;
}

export function NeatReportsTable({
  title,
  subtitle,
  rows,
  viewAllHref,
  viewAllLabel = "View All",
  showReporter = false,
  emptyMessage = "No reports recorded yet.",
  initialVisibleCount = 8,
}: {
  title: string;
  subtitle: string;
  rows: NeatReportRow[];
  viewAllHref: string;
  viewAllLabel?: string;
  showReporter?: boolean;
  emptyMessage?: string;
  initialVisibleCount?: number;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [priorityFilter, setPriorityFilter] = useState<string>("All");
  const [showAllRows, setShowAllRows] = useState(false);

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    categoryFilter !== "All" ||
    statusFilter !== "All" ||
    priorityFilter !== "All";

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return rows.filter(({ report }) => {
      const category =
        report.verified_category ?? report.suggested_category ?? "Pending";
      const priority =
        report.verified_priority ?? report.suggested_priority ?? "";

      if (categoryFilter !== "All" && category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== "All" && report.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== "All" && priority !== priorityFilter) {
        return false;
      }

      if (q) {
        const haystack = [
          report.location,
          report.description,
          category,
          priority,
          report.status,
          report.reporter?.name ?? "",
          report.id,
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [rows, searchQuery, categoryFilter, statusFilter, priorityFilter]);

  const displayedRows =
    hasActiveFilter || showAllRows
      ? filteredRows
      : filteredRows.slice(0, initialVisibleCount);

  function resetFilters() {
    setSearchQuery("");
    setCategoryFilter("All");
    setStatusFilter("All");
    setPriorityFilter("All");
  }

  return (
    <div className="rounded-[26px] border border-theme bg-card p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-primary">{title}</h2>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>
        <Link
          href={viewAllHref}
          className="inline-flex items-center gap-1 rounded-xl border border-theme bg-card-alt px-3.5 py-2 text-xs font-bold text-primary hover:border-[#DC2626] hover:text-[#DC2626] transition"
        >
          {viewAllLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Live Search & Filter Bar */}
      {rows.length > 0 && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-theme bg-card-alt/70 p-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[210px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                showReporter
                  ? "Search location, description, reporter, or category..."
                  : "Search location, description, or category..."
              }
              aria-label={`Search ${title}`}
              className="w-full rounded-xl border border-theme bg-card pl-8 pr-8 py-2 text-xs text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-[#DC2626]"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Category Dropdown */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="w-full sm:w-auto rounded-xl border border-theme bg-card px-3 py-2 text-xs font-semibold text-primary focus:border-[#DC2626] focus:outline-none"
          >
            <option value="All">All Categories</option>
            {ISSUE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Status Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="w-full sm:w-auto rounded-xl border border-theme bg-card px-3 py-2 text-xs font-semibold text-primary focus:border-[#DC2626] focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {REPORT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {/* Priority Dropdown */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="w-full sm:w-auto rounded-xl border border-theme bg-card px-3 py-2 text-xs font-semibold text-primary focus:border-[#DC2626] focus:outline-none"
          >
            <option value="All">All Priorities</option>
            {PRIORITY_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level} Priority
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3 py-2 text-xs font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-theme bg-card-alt p-10 text-center text-xs text-muted">
          {emptyMessage}
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-theme bg-card-alt p-10 text-center space-y-2.5">
          <p className="text-xs font-bold text-primary">
            No matching reports found.
          </p>
          <p className="text-[11px] text-muted">
            Try adjusting your search keywords or resetting the active filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-[11px] text-muted px-1">
            <span>
              Showing{" "}
              <strong className="text-primary">{displayedRows.length}</strong>{" "}
              of <strong className="text-primary">{filteredRows.length}</strong>{" "}
              {hasActiveFilter ? "matching " : ""}
              {filteredRows.length === 1 ? "report" : "reports"}
            </span>
          </div>

          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-theme text-[10px] font-bold uppercase tracking-wider text-muted">
                  <th className="py-3 pr-4">Report &amp; Location</th>
                  {showReporter && <th className="py-3 pr-4">Reporter</th>}
                  <th className="py-3 pr-4">Category</th>
                  <th className="py-3 pr-4">Priority</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Date &amp; Time</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--civix-border)] text-xs">
                {displayedRows.map(
                  ({ id, report, actionHref, actionLabel, dateIso }) => {
                    const category =
                      report.verified_category ??
                      report.suggested_category ??
                      "Pending";
                    const priority =
                      report.verified_priority ?? report.suggested_priority;
                    const isVerified = Boolean(report.verified_category);

                    return (
                      <tr
                        key={id}
                        className="group hover:bg-card-alt/80 transition-colors"
                      >
                        <td className="py-3.5 pr-4 max-w-[300px]">
                          <div className="flex items-center gap-3">
                            {report.image_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={report.image_url}
                                alt={report.location}
                                className="h-10 w-10 shrink-0 rounded-xl object-cover border border-theme"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-theme bg-card-alt text-muted">
                                <ImageIcon className="h-4 w-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-bold text-primary flex items-center gap-1">
                                <MapPin className="h-3 w-3 shrink-0 text-[#DC2626]" />
                                <span className="truncate">
                                  {report.location}
                                </span>
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-muted">
                                {report.description}
                              </p>
                            </div>
                          </div>
                        </td>

                        {showReporter && (
                          <td className="py-3.5 pr-4 whitespace-nowrap font-medium text-primary">
                            {report.reporter?.name ?? "Resident"}
                          </td>
                        )}

                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <span className="rounded-lg border border-theme bg-card-alt px-2.5 py-1 text-[11px] font-semibold text-primary">
                            {category}
                          </span>
                        </td>

                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <PriorityBadge
                            priority={priority}
                            isSuggested={!isVerified}
                          />
                        </td>

                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <StatusBadge status={report.status} />
                        </td>

                        <td className="py-3.5 pr-4 whitespace-nowrap text-[11px] text-muted">
                          {new Date(dateIso).toLocaleString("en-PH", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>

                        <td className="py-3.5 text-right whitespace-nowrap">
                          <Link
                            href={actionHref}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#DC2626]/10 px-3 py-1.5 text-[11px] font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition"
                          >
                            {actionLabel}
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>

          {!hasActiveFilter && filteredRows.length > initialVisibleCount && (
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllRows((prev) => !prev)}
                className="rounded-xl border border-theme bg-card-alt px-4 py-2 text-xs font-bold text-primary hover:border-[#DC2626] hover:text-[#DC2626] transition"
              >
                {showAllRows
                  ? "Show fewer reports"
                  : `Show all ${filteredRows.length} reports`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
