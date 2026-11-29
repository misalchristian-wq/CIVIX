"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Zap } from "lucide-react";
import type { Profile } from "@/lib/types";
import { Navbar } from "./Navbar";

const FULLSCREEN_PREFIXES = [
  "/admin",
  "/dashboard",
  "/report",
  "/my-reports",
  "/reports",
  "/maintenance",
  "/analytics",
  "/settings",
  "/login",
  "/register",
  "/verified",
];

export function PublicChrome({
  profile,
  email,
  children,
}: {
  profile: Profile | null;
  email: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isFullScreen = FULLSCREEN_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (isFullScreen) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-app text-primary">
      <Navbar profile={profile} email={email} />
      <main className="flex-1">{children}</main>
      <footer className="mt-12 border-t border-theme bg-card">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#DC2626] text-white">
              <Zap className="h-4 w-4" strokeWidth={2.4} />
            </span>
            <span className="text-xs font-extrabold tracking-tight text-primary">
              CIVIX
            </span>
            <span className="text-xs text-muted">
              · Panabo City Infrastructure Dispatch System
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted">
            <Link href="/feed" className="font-semibold hover:text-primary transition">
              Completed Works Feed
            </Link>
            <span>·</span>
            <span>Human-Verified AI Triage · RA 10173 Aligned</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
