import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { AnimatedStatValue } from "./AnimatedStatValue";

export type BentoTone =
  | "red"
  | "white"
  | "sky"
  | "yellow"
  | "mint"
  | "cyan"
  | "coral";

interface BentoStatCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  href: string;
  linkLabel?: string;
  tone?: BentoTone;
  icon: LucideIcon;
  tilt?: "none" | "left" | "right";
}

export function BentoStatCard({
  title,
  value,
  subtitle,
  href,
  linkLabel = "View report",
  tone = "white",
  icon: Icon,
  tilt = "none",
}: BentoStatCardProps) {
  const isRed = tone === "red" || tone === "coral";

  const tiltClass =
    tilt === "left"
      ? "hover:-rotate-1"
      : tilt === "right"
        ? "hover:rotate-1"
        : "";

  const cardSurface = isRed
    ? "bg-gradient-to-br from-[#B91C1C] via-[#DC2626] to-[#991B1B] text-white border border-red-500/20 shadow-lg shadow-red-600/15"
    : "bg-card text-primary border border-theme shadow-sm hover:border-[#DC2626]/50";

  const iconSurface = isRed
    ? "bg-white/15 text-white border border-white/20 backdrop-blur-sm"
    : "bg-[#DC2626] text-white shadow-sm";

  return (
    <Link
      href={href}
      className={`civix-fade-up group flex flex-col justify-between rounded-[24px] p-5 transition-all duration-300 hover:-translate-y-1 ${cardSurface} ${tiltClass}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105 ${iconSurface}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <span
          className={`text-right text-xs font-bold leading-snug max-w-[120px] ${
            isRed ? "text-red-100" : "text-muted"
          }`}
        >
          {title}
        </span>
      </div>

      <div className="mt-5">
        <p
          className={`text-3xl font-extrabold tracking-tight ${
            isRed ? "text-white" : "text-primary"
          }`}
        >
          <AnimatedStatValue value={value} />
        </p>
        <p
          className={`mt-1 text-xs font-semibold ${
            isRed ? "text-red-100/85" : "text-muted"
          }`}
        >
          {subtitle}
        </p>
      </div>

      <div
        className={`mt-4 flex items-center gap-1.5 text-xs font-bold ${
          isRed ? "text-white" : "text-[#DC2626]"
        }`}
      >
        <span>{linkLabel}</span>
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
      </div>
    </Link>
  );
}
