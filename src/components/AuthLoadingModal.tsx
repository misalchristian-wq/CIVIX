"use client";

import { Check, Zap } from "lucide-react";

interface AuthLoadingModalProps {
  title: string;
  subtitle: string;
  stage: 1 | 2 | 3;
  steps?: [string, string, string];
}

export function AuthLoadingModal({
  title,
  subtitle,
  stage,
  steps = [
    "Authenticating credentials",
    "Verifying account & role",
    "Launching CIVIX workspace",
  ],
}: AuthLoadingModalProps) {
  const progressPct = stage === 1 ? 35 : stage === 2 ? 70 : 94;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-md p-4"
    >
      <div className="civix-modal-pop w-full max-w-sm rounded-[28px] border border-theme bg-card px-7 py-8 shadow-2xl flex flex-col items-center text-center">
        {/* Multi-layered Radar + Counter-Rotating Orbital Loader */}
        <div className="relative flex h-24 w-24 items-center justify-center">
          {/* Expanding Civic Radar Waves */}
          <span className="civix-radar-wave absolute inset-2 rounded-full border-2 border-[#DC2626]/45" />
          <span className="civix-radar-wave-delay absolute inset-2 rounded-full border-2 border-[#DC2626]/30" />

          {/* Outer Clockwise Orbit Ring + Glowing Node */}
          <div className="civix-orbit-cw absolute inset-0 rounded-full border-2 border-transparent border-t-[#DC2626] border-r-[#DC2626]/40">
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full bg-[#DC2626] shadow-[0_0_10px_#DC2626]" />
          </div>

          {/* Inner Counter-Clockwise Orbit Ring + Accent Node */}
          <div className="civix-orbit-ccw absolute inset-2.5 rounded-full border-2 border-transparent border-b-[#38BDF8] border-l-[#38BDF8]/40">
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-2 w-2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" />
          </div>

          {/* Center Glowing CIVIX Emblem */}
          <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#EF4444] via-[#DC2626] to-[#991B1B] text-white shadow-lg shadow-red-600/35">
            <Zap className="h-6 w-6 fill-white/20" strokeWidth={2.4} />
          </div>
        </div>

        <h3 className="mt-5 text-base font-extrabold text-primary tracking-tight">
          {title}
        </h3>
        <p className="mt-1 text-xs font-semibold text-muted">{subtitle}</p>

        {/* Smooth Shimmering Progress Track */}
        <div className="mt-5 w-full overflow-hidden rounded-full bg-input h-2 border border-theme">
          <div
            className="relative h-full rounded-full bg-gradient-to-r from-[#B91C1C] via-[#DC2626] to-[#F97316] transition-all duration-500 ease-out overflow-hidden"
            style={{ width: `${progressPct}%` }}
          >
            <div className="civix-shimmer-slide absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent" />
          </div>
        </div>

        {/* Live 3-Stage Checklist */}
        <div className="mt-5 w-full space-y-2 text-left">
          {steps.map((label, idx) => {
            const stepNum = idx + 1;
            const done = stage > stepNum;
            const active = stage === stepNum;
            return (
              <div
                key={label}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs transition-all ${
                  active
                    ? "bg-[#DC2626]/10 border border-[#DC2626]/25 text-primary font-bold"
                    : done
                      ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold"
                      : "bg-card-alt border border-theme text-muted opacity-65"
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                    done
                      ? "bg-emerald-600 text-white"
                      : active
                        ? "bg-[#DC2626] text-white"
                        : "bg-input text-muted"
                  }`}
                >
                  {done ? (
                    <Check className="h-3 w-3" strokeWidth={3} />
                  ) : active ? (
                    <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                  ) : (
                    stepNum
                  )}
                </span>
                <span className="truncate">{label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
