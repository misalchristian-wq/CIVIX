"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Home,
  Camera,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  Map as MapIcon,
  Users,
  ClipboardCheck,
  Navigation,
  Zap,
  BarChart3,
} from "lucide-react";
import type { Profile } from "@/lib/types";
import type { UserRole } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { useTheme } from "./ThemeProvider";
import { NotificationsBell } from "./NotificationsBell";

interface AppShellProps {
  profile: Profile;
  openCount?: number;
  totalCount?: number;
  children: React.ReactNode;
}

interface NavLinkItem {
  href: string;
  label: string;
  icon: typeof Home;
  badge?: number;
}

function getNavForRole(role: UserRole, openCount: number): NavLinkItem[] {
  if (role === "Administrator") {
    return [
      { href: "/admin", label: "Home", icon: Home },
      {
        href: "/admin/reports",
        label: "View Reports",
        icon: ClipboardCheck,
        badge: openCount,
      },
      { href: "/admin/teams", label: "Team Leaders", icon: Users },
      { href: "/admin/map", label: "Map", icon: MapIcon },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/settings", label: "Settings", icon: Settings },
    ];
  }

  if (role === "Maintenance Personnel") {
    return [
      { href: "/maintenance", label: "Home", icon: Home },
      {
        href: "/maintenance/reports",
        label: "Reports",
        icon: Navigation,
        badge: openCount,
      },
      { href: "/settings", label: "Settings", icon: Settings },
    ];
  }

  return [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/report", label: "Upload Report", icon: Camera },
    {
      href: "/my-reports",
      label: "My Reports",
      icon: FileText,
      badge: openCount,
    },
    { href: "/settings", label: "Settings", icon: Settings },
  ];
}

export function AppShell({
  profile,
  openCount = 0,
  totalCount = 0,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const navItems = getNavForRole(profile.role, openCount);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const initials = profile.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen w-full bg-app text-primary flex flex-col lg:flex-row transition-colors duration-200">
      {/* Mobile Header */}
      <div className="flex lg:hidden items-center justify-between gap-2 border-b border-theme px-4 py-3.5 bg-sidebar sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#DC2626] to-[#FF5A3D] text-xs font-extrabold text-white">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-primary leading-tight">
              {profile.name}
            </p>
            <p className="truncate text-[11px] text-muted">{profile.role}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <NotificationsBell role={profile.role} />
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-xl bg-input p-2 text-primary"
            aria-label="Toggle sidebar"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Full-Height Left Persistent Sidebar (Strictly Role-Scoped) */}
      <aside
        className={`${
          mobileOpen ? "flex" : "hidden"
        } lg:flex w-full lg:w-[272px] lg:h-screen lg:sticky lg:top-0 shrink-0 flex-col justify-between border-b lg:border-b-0 lg:border-r border-theme bg-sidebar p-5 overflow-y-auto transition-colors duration-200`}
      >
        <div className="space-y-6">
          {/* User Profile Header */}
          <div className="hidden lg:flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#DC2626] to-[#FF5A3D] text-xs font-extrabold text-white shadow-sm">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-primary">
                  {profile.name}
                </p>
                <p className="truncate text-[11px] font-medium text-muted">
                  {profile.role}
                </p>
              </div>
            </div>
            <NotificationsBell role={profile.role} />
          </div>

          {/* Role Inbox Counter */}
          <div className="px-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-primary">
                  CIVIX
                </span>
                <Zap className="h-4 w-4 text-[#DC2626]" />
              </div>
              <span className="rounded-full bg-[#D9F99D] px-2.5 py-0.5 text-[11px] font-extrabold text-[#111216]">
                {openCount} active
              </span>
            </div>
            <p className="mt-1 text-[11px] text-muted">
              {totalCount} total reports in workspace
            </p>
          </div>

          {/* Role-Specific Navigation */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isExactRoot =
                item.href === "/admin" ||
                item.href === "/dashboard" ||
                item.href === "/maintenance";
              const active = isExactRoot
                ? pathname === item.href
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                    active
                      ? "bg-[#DC2626] text-white shadow-sm shadow-red-600/20"
                      : "text-muted hover:bg-input hover:text-primary"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-[#DC2626]/15 text-[#DC2626]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Light/Dark Smooth Slider + Logout */}
        <div className="mt-6 space-y-3 pt-4 border-t border-theme">
          <div className="relative grid grid-cols-2 rounded-full bg-input p-1">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full shadow-sm transition-transform duration-300 ease-out ${
                theme === "dark"
                  ? "translate-x-0 bg-[#D9F99D]"
                  : "translate-x-full bg-white"
              }`}
            />
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`relative z-10 flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-colors ${
                theme === "dark"
                  ? "text-[#111216]"
                  : "text-muted hover:text-primary"
              }`}
              aria-label="Dark mode"
            >
              <Moon className="h-3.5 w-3.5" />
              Dark
            </button>
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`relative z-10 flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-colors ${
                theme === "light"
                  ? "text-[#111216]"
                  : "text-muted hover:text-primary"
              }`}
              aria-label="Light mode"
            >
              <Sun className="h-3.5 w-3.5" />
              Light
            </button>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="w-full flex items-center justify-center gap-2 rounded-2xl border border-theme bg-card-alt py-2.5 text-xs font-bold text-muted hover:border-[#DC2626] hover:text-[#DC2626] transition"
          >
            <LogOut className="h-4 w-4" />
            <span>{signingOut ? "Logging out..." : "Logout"}</span>
          </button>
        </div>
      </aside>

      {/* Full-Width Edge-to-Edge Main Workspace */}
      <main className="flex-1 min-w-0 overflow-x-hidden min-h-screen bg-app p-4 sm:p-6 lg:p-7">
        {children}
      </main>
    </div>
  );
}
