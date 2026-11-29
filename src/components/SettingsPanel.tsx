"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sun,
  Moon,
  Bell,
  ShieldCheck,
  User,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Type,
} from "lucide-react";
import { useTheme, type FontSizeMode } from "./ThemeProvider";
import type { Profile } from "@/lib/types";

function SmoothToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-300 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] ${
        checked
          ? "bg-[#DC2626] border-[#DC2626]"
          : "bg-input border-theme"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-md transform transition-transform duration-300 ease-out ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export function SettingsPanel({
  profile,
  email,
}: {
  profile: Profile;
  email: string | null;
}) {
  const router = useRouter();
  const {
    theme,
    setTheme,
    animationsEnabled,
    setAnimationsEnabled,
    fontSize,
    setFontSize,
  } = useTheme();
  const [displayName, setDisplayName] = useState(profile.name);
  const [notifyStatus, setNotifyStatus] = useState(true);
  const [notifyDispatch, setNotifyDispatch] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: displayName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save profile.");
        return;
      }
      router.refresh();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-12 items-start">
      {/* Account & Profile Card */}
      <form
        onSubmit={handleSave}
        className="civix-fade-up xl:col-span-7 rounded-[26px] border border-theme bg-card p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DC2626]/10 text-[#DC2626]">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-primary">
              Profile &amp; Account
            </h2>
            <p className="text-xs text-muted">
              Manage your CIVIX display information and workspace alerts.
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-[#DC2626]/40 bg-[#DC2626]/10 p-3 text-xs font-semibold text-[#DC2626]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {saved && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-600">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Settings saved successfully.
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-theme bg-input px-4 py-3 text-sm text-primary focus:border-[#DC2626] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted">
              Assigned Role
            </label>
            <input
              type="text"
              disabled
              value={profile.role}
              className="mt-2 w-full rounded-2xl border border-theme bg-card-alt px-4 py-3 text-sm font-semibold text-muted"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted">
            Email Address
          </label>
          <input
            type="email"
            disabled
            value={email ?? ""}
            className="mt-2 w-full rounded-2xl border border-theme bg-card-alt px-4 py-3 text-sm text-muted"
          />
        </div>

        <div className="space-y-3 pt-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
            <Bell className="h-3.5 w-3.5 text-[#DC2626]" />
            Notifications
          </p>
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-theme bg-card-alt p-3.5">
            <div>
              <p className="text-xs font-bold text-primary">
                Report Status Updates
              </p>
              <p className="text-[11px] text-muted">
                Alert when a report moves through Review, Assigned, or Resolved.
              </p>
            </div>
            <SmoothToggle
              checked={notifyStatus}
              onChange={setNotifyStatus}
              label="Toggle report status updates"
            />
          </div>
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-theme bg-card-alt p-3.5">
            <div>
              <p className="text-xs font-bold text-primary">
                Dispatch &amp; Assignment Alerts
              </p>
              <p className="text-[11px] text-muted">
                Notify maintenance team leaders immediately upon admin approval.
              </p>
            </div>
            <SmoothToggle
              checked={notifyDispatch}
              onChange={setNotifyDispatch}
              label="Toggle dispatch and assignment alerts"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-2xl bg-[#DC2626] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#B91C1C] transition disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Preferences"}
        </button>
      </form>

      {/* Appearance + Motion + Privacy Cards */}
      <div className="xl:col-span-5 space-y-5">
        {/* Theme Selector with Smooth Sliding Pill */}
        <div
          className="civix-fade-up rounded-[26px] border border-theme bg-card p-6 shadow-sm space-y-4"
          style={{ animationDelay: "60ms" }}
        >
          <h2 className="text-base font-bold text-primary">Appearance</h2>
          <p className="text-xs text-muted">
            Switch between crisp Light Mode and sleek Dark Bento Mode anytime.
          </p>

          <div className="relative grid grid-cols-2 rounded-2xl border border-theme bg-card-alt p-1.5">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-xl bg-[#DC2626] shadow-sm transition-transform duration-300 ease-out ${
                theme === "dark" ? "translate-x-full" : "translate-x-0"
              }`}
            />
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`relative z-10 flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition-colors ${
                theme === "light" ? "text-white" : "text-muted hover:text-primary"
              }`}
            >
              <Sun className="h-4 w-4" />
              Light Mode
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`relative z-10 flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition-colors ${
                theme === "dark" ? "text-white" : "text-muted hover:text-primary"
              }`}
            >
              <Moon className="h-4 w-4" />
              Dark Mode
            </button>
          </div>
        </div>

        {/* Text Size / Large Font Accessibility Card */}
        <div
          className="civix-fade-up rounded-[26px] border border-theme bg-card p-6 shadow-sm space-y-4"
          style={{ animationDelay: "90ms" }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DC2626]/10 text-[#DC2626]">
                <Type className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-primary">
                  Text Size &amp; Readability
                </h2>
                <p className="text-[11px] text-muted">
                  Scale interface text for comfortable reading
                </p>
              </div>
            </div>
            <span className="rounded-full bg-[#DC2626]/10 px-2.5 py-0.5 text-[10px] font-extrabold text-[#DC2626]">
              {fontSize === "normal"
                ? "100%"
                : fontSize === "large"
                  ? "112%"
                  : "122%"}
            </span>
          </div>

          <div className="relative grid grid-cols-3 rounded-2xl border border-theme bg-card-alt p-1.5">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc(33.333%-4px)] rounded-xl bg-[#DC2626] shadow-sm transition-transform duration-300 ease-out ${
                fontSize === "normal"
                  ? "translate-x-0"
                  : fontSize === "large"
                    ? "translate-x-full"
                    : "translate-x-[200%]"
              }`}
            />
            {(
              [
                { id: "normal", label: "Standard", sample: "A" },
                { id: "large", label: "Large", sample: "A+" },
                { id: "xlarge", label: "Extra Large", sample: "A++" },
              ] as Array<{ id: FontSizeMode; label: string; sample: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFontSize(opt.id)}
                className={`relative z-10 flex flex-col items-center justify-center rounded-xl py-2.5 text-[11px] font-bold transition-colors ${
                  fontSize === opt.id
                    ? "text-white"
                    : "text-muted hover:text-primary"
                }`}
              >
                <span className="text-xs font-extrabold">{opt.sample}</span>
                <span className="mt-0.5 leading-none">{opt.label}</span>
              </button>
            ))}
          </div>

          <p className="rounded-2xl border border-theme bg-card-alt px-3.5 py-2.5 text-xs text-muted leading-relaxed">
            <strong className="text-primary">Preview:</strong> Report damaged
            roads, streetlights, and drainage across Panabo City with clear,
            readable text across every dashboard.
          </p>
        </div>

        {/* System Animations & Reduced Motion Card */}
        <div
          className="civix-fade-up rounded-[26px] border border-theme bg-card p-6 shadow-sm space-y-4"
          style={{ animationDelay: "120ms" }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A88BFF]/25 text-[#7C3AED] dark:text-[#C4B5FD]">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-primary">
                  System Animations
                </h2>
                <p className="text-[11px] text-muted">
                  Smooth motion, chart sweeps &amp; sliders
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                animationsEnabled
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-input text-muted"
              }`}
            >
              {animationsEnabled ? "On" : "Off"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-2xl border border-theme bg-card-alt p-4">
            <div>
              <p className="text-xs font-bold text-primary">
                Enable Interface Animations
              </p>
              <p className="mt-0.5 text-[11px] text-muted leading-relaxed">
                Turn off for Reduced Motion mode across dashboards, charts,
                drawers, AI scanner, and live route animations.
              </p>
            </div>
            <SmoothToggle
              checked={animationsEnabled}
              onChange={setAnimationsEnabled}
              label="Toggle system animations"
            />
          </div>
        </div>

        <div
          className="civix-fade-up rounded-[26px] border border-theme bg-card p-6 shadow-sm space-y-3"
          style={{ animationDelay: "180ms" }}
        >
          <div className="flex items-center gap-2 text-sm font-bold text-primary">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Data Privacy (RA 10173)
          </div>
          <p className="text-xs text-muted leading-relaxed">
            CIVIX enforces Supabase Row Level Security so residents only access
            their own reports, maintenance crews only access assigned tasks, and
            personal data is excluded from AI classification calls.
          </p>
        </div>
      </div>
    </div>
  );
}
