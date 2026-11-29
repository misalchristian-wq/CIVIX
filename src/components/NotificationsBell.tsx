"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Bell,
  X,
  CheckCheck,
  RefreshCw,
  Clock,
  ArrowRight,
  AlertCircle,
  Inbox,
} from "lucide-react";
import type { NotificationItem } from "@/lib/types";
import type { UserRole } from "@/lib/constants";

interface PendingAlert {
  id: string;
  report_id: string;
  title: string;
  message: string;
  created_at: string;
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  );
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function NotificationsBell({ role }: { role: UserRole }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [pendingAlerts, setPendingAlerts] = useState<PendingAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications?: NotificationItem[];
        pendingAlerts?: PendingAlert[];
      };
      setNotifications(data.notifications ?? []);
      setPendingAlerts(data.pendingAlerts ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const totalBadgeCount = unreadCount + pendingAlerts.length;

  const visibleNotifications =
    filter === "unread"
      ? notifications.filter((n) => !n.is_read)
      : notifications;

  async function markOneRead(id: string) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
  }

  async function markAllRead() {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    try {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
    } finally {
      setMarkingAll(false);
    }
  }

  function getTargetHref(reportId: string | null): string {
    if (role === "Maintenance Personnel") {
      return "/maintenance/reports";
    }
    if (reportId) {
      return `/reports/${reportId}`;
    }
    return role === "Administrator" ? "/admin/reports" : "/my-reports";
  }

  async function handleNotificationClick(item: NotificationItem) {
    if (!item.is_read) {
      await markOneRead(item.id);
    }
    setOpen(false);
    router.push(getTargetHref(item.report_id));
  }

  function handlePendingAlertClick(alert: PendingAlert) {
    setOpen(false);
    router.push(`/admin/reports?inspect=${alert.report_id}`);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          loadNotifications();
        }}
        title="Open Notifications Center"
        aria-label="Open Notifications Center"
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#A88BFF] text-[#111216] hover:brightness-110 active:scale-95 transition cursor-pointer shadow-sm"
      >
        <Bell
          className={`h-4 w-4 ${totalBadgeCount > 0 ? "civix-bell-wiggle" : ""}`}
        />
        {totalBadgeCount > 0 && (
          <span className="absolute -right-1 -top-1 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-extrabold text-white ring-2 ring-[var(--civix-sidebar)]">
            {totalBadgeCount > 9 ? "9+" : totalBadgeCount}
          </span>
        )}
      </button>

      {/* Slide-Over Notifications Center Drawer rendered via Portal above Leaflet maps */}
      {open &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex justify-end bg-black/50 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="civix-slide-in-right flex h-full w-full max-w-md flex-col border-l border-theme bg-card text-primary shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 border-b border-theme px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#A88BFF] text-[#111216]">
                    <Bell
          className={`h-4 w-4 ${totalBadgeCount > 0 ? "civix-bell-wiggle" : ""}`}
        />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-primary">
                      Notifications Center
                    </h2>
                    <p className="text-[11px] text-muted">
                      {totalBadgeCount > 0
                        ? `${totalBadgeCount} active ${totalBadgeCount === 1 ? "alert" : "alerts"}`
                        : "All caught up"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={loadNotifications}
                    disabled={loading}
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-theme bg-card-alt text-muted hover:text-primary transition"
                    title="Refresh notifications"
                    aria-label="Refresh notifications"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-theme bg-card-alt text-muted hover:text-[#DC2626] transition"
                    aria-label="Close notifications"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Filter & Mark All Read Bar */}
              <div className="flex items-center justify-between gap-2 border-b border-theme bg-card-alt/60 px-5 py-2.5">
                <div className="flex items-center gap-1 rounded-xl border border-theme bg-card p-1">
                  <button
                    type="button"
                    onClick={() => setFilter("all")}
                    className={`rounded-lg px-3 py-1 text-[11px] font-bold transition ${
                      filter === "all"
                        ? "bg-[#DC2626] text-white"
                        : "text-muted hover:text-primary"
                    }`}
                  >
                    All ({notifications.length + pendingAlerts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter("unread")}
                    className={`rounded-lg px-3 py-1 text-[11px] font-bold transition ${
                      filter === "unread"
                        ? "bg-[#DC2626] text-white"
                        : "text-muted hover:text-primary"
                    }`}
                  >
                    Unread ({unreadCount + pendingAlerts.length})
                  </button>
                </div>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    disabled={markingAll}
                    className="inline-flex items-center gap-1 rounded-xl border border-theme bg-card px-2.5 py-1.5 text-[11px] font-bold text-primary hover:border-[#DC2626] hover:text-[#DC2626] transition disabled:opacity-50"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              {/* Notifications List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Admin Pending Verification Queue Alerts */}
                {role === "Administrator" && pendingAlerts.length > 0 && (
                  <div className="space-y-2">
                    <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-[#DC2626] flex items-center gap-1.5">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Awaiting Admin Verification ({pendingAlerts.length})
                    </p>
                    {pendingAlerts.map((alert) => (
                      <button
                        key={alert.id}
                        type="button"
                        onClick={() => handlePendingAlertClick(alert)}
                        className="w-full text-left rounded-2xl border border-[#DC2626]/25 bg-[#DC2626]/[0.06] p-3.5 hover:border-[#DC2626] transition group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-extrabold text-primary">
                            {alert.title}
                          </span>
                          <span className="shrink-0 text-[10px] font-semibold text-muted inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatRelativeTime(alert.created_at)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted leading-relaxed">
                          {alert.message}
                        </p>
                        <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#DC2626] group-hover:translate-x-0.5 transition-transform">
                          Review in Queue <ArrowRight className="h-3 w-3" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Personal Notifications from Supabase */}
                <div className="space-y-2">
                  {role === "Administrator" && pendingAlerts.length > 0 && (
                    <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-muted">
                      Recent Activity Updates
                    </p>
                  )}

                  {visibleNotifications.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-theme bg-card-alt p-8 text-center space-y-2">
                      <Inbox className="mx-auto h-7 w-7 text-muted" />
                      <p className="text-xs font-bold text-primary">
                        {filter === "unread"
                          ? "No unread activity updates"
                          : "No activity updates yet"}
                      </p>
                      <p className="text-[11px] text-muted">
                        Status changes, dispatch updates, and verification
                        alerts will appear here automatically.
                      </p>
                    </div>
                  ) : (
                    visibleNotifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNotificationClick(item)}
                        className={`w-full text-left rounded-2xl border p-3.5 transition group ${
                          item.is_read
                            ? "border-theme bg-card-alt/60 opacity-80 hover:opacity-100 hover:border-[#DC2626]/40"
                            : "border-[#A88BFF]/50 bg-[#A88BFF]/10 hover:border-[#DC2626]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {!item.is_read && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#DC2626]" />
                            )}
                            <span className="text-xs font-extrabold text-primary truncate">
                              {item.title}
                            </span>
                          </div>
                          <span className="shrink-0 text-[10px] font-semibold text-muted inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatRelativeTime(item.created_at)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted leading-relaxed">
                          {item.message}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px] font-bold">
                          <span className="text-[#DC2626] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                            Open Details <ArrowRight className="h-3 w-3" />
                          </span>
                          {!item.is_read && (
                            <span className="text-[10px] text-muted">
                              Tap to mark read
                            </span>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
