"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Zap, Menu, X, LogOut, Sun, Moon, LayoutDashboard } from "lucide-react";
import type { Profile } from "@/lib/types";
import type { UserRole } from "@/lib/constants";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { useTheme } from "@/components/ThemeProvider";

function getHomePathForRole(role: UserRole): string {
  if (role === "Administrator") return "/admin";
  if (role === "Maintenance Personnel") return "/maintenance";
  return "/dashboard";
}

interface NavbarProps {
  profile: Profile | null;
  email: string | null;
}

export function Navbar({ profile, email }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const navItems = !profile
    ? [
        { href: "/", label: "Home" },
        { href: "/feed", label: "Completed Feed" },
        { href: "/#sectors", label: "Sectors" },
        { href: "/#workflow", label: "Workflow" },
        { href: "/#safeguards", label: "Safeguards" },
      ]
    : [
        { href: "/", label: "Home" },
        { href: "/feed", label: "Completed Feed" },
        {
          href: getHomePathForRole(profile.role),
          label: "Workspace",
        },
      ];

  const initials = (profile?.name ?? "CX")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  async function handleSignOut() {
    if (!isSupabaseConfigured()) return;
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

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl rounded-[22px] border border-theme bg-card/90 backdrop-blur-md shadow-sm">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left Brand Emblem */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DC2626] text-white shadow-sm transition-transform group-hover:scale-105">
              <Zap className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-primary">
                CIVIX
              </span>
              <span className="hidden sm:block text-[10px] font-semibold text-muted">
                Panabo City Dispatch
              </span>
            </div>
          </Link>

          {/* Centered Pill Navigation */}
          <nav className="hidden md:flex items-center gap-1 rounded-2xl bg-card-alt/80 p-1 border border-theme">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : !item.href.startsWith("/#") &&
                    (pathname === item.href ||
                      pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                    active
                      ? "bg-[#DC2626] text-white shadow-sm"
                      : "text-muted hover:text-primary hover:bg-card"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Theme Toggle + Login / Signed-In Profile */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {/* Compact Smooth Sliding Light / Dark Switch matching Sidebar UI */}
            <div
              className="relative grid grid-cols-2 rounded-xl border border-theme bg-card-alt p-1"
              role="group"
              aria-label="Theme switcher"
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-card shadow-sm transition-transform duration-300 ease-out ${
                  theme === "dark" ? "translate-x-full" : "translate-x-0"
                }`}
              />
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`relative z-10 inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                  theme === "light"
                    ? "text-primary"
                    : "text-muted hover:text-primary"
                }`}
                title="Light mode"
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`relative z-10 inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                  theme === "dark"
                    ? "text-primary"
                    : "text-muted hover:text-primary"
                }`}
                title="Dark mode"
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
            </div>

            {profile ? (
              <div className="flex items-center gap-2.5 pl-1">
                <Link
                  href={getHomePathForRole(profile.role)}
                  className="inline-flex items-center gap-2 rounded-xl border border-theme bg-card-alt px-3 py-1.5 hover:border-[#DC2626]/50 transition"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#DC2626] text-[11px] font-extrabold text-white">
                    {initials}
                  </span>
                  <div className="text-left leading-tight">
                    <p className="text-xs font-bold text-primary max-w-[120px] truncate">
                      {profile.name}
                    </p>
                    <p className="text-[10px] font-semibold text-[#DC2626]">
                      {profile.role}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-theme bg-card-alt px-3 py-2 text-xs font-bold text-muted hover:border-[#DC2626]/50 hover:text-[#DC2626] transition disabled:opacity-50"
                  title={email ?? "Sign out"}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {signingOut ? "..." : "Logout"}
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="rounded-xl bg-[#DC2626] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#B91C1C] transition"
              >
                Login
              </Link>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-theme bg-card-alt text-primary"
              aria-label="Toggle color theme"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-theme bg-card-alt text-primary"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-theme px-4 pb-5 pt-4 space-y-2">
            {profile && (
              <Link
                href={getHomePathForRole(profile.role)}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-2xl border border-theme bg-card-alt p-3 mb-2"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#DC2626] text-xs font-extrabold text-white">
                  {initials}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-primary truncate">
                    {profile.name}
                  </p>
                  <p className="text-[11px] font-semibold text-[#DC2626]">
                    {profile.role}
                  </p>
                </div>
                <LayoutDashboard className="h-4 w-4 text-muted" />
              </Link>
            )}

            <div className="space-y-1">
              {navItems.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : !item.href.startsWith("/#") && pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`block rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                      active
                        ? "bg-[#DC2626] text-white"
                        : "text-primary hover:bg-card-alt"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>

            {profile ? (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-theme bg-card-alt py-2.5 text-xs font-bold text-primary hover:border-[#DC2626] hover:text-[#DC2626] transition"
              >
                <LogOut className="h-4 w-4" />
                {signingOut ? "Logging out..." : "Logout"}
              </button>
            ) : (
              <div className="pt-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block w-full rounded-xl bg-[#DC2626] py-2.5 text-center text-xs font-bold text-white shadow-sm hover:bg-[#B91C1C] transition"
                >
                  Login
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
