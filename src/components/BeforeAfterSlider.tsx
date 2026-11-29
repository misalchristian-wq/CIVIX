"use client";

import { useState } from "react";
import { MoveHorizontal, Maximize2, Columns2, SlidersHorizontal } from "lucide-react";

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  location: string;
  onOpenLightbox?: (url: string) => void;
}

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  location,
  onOpenLightbox,
}: BeforeAfterSliderProps) {
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [mode, setMode] = useState<"slider" | "split">("slider");

  return (
    <div className="border-y border-theme bg-card-alt">
      {/* Compact Mode Toggle Strip */}
      <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-theme bg-card/70 text-[11px]">
        <span className="font-bold text-muted">
          {mode === "slider"
            ? "Drag slider left or right to compare Before & After"
            : "Side-by-side photo comparison"}
        </span>

        <div className="relative inline-grid grid-cols-2 rounded-xl border border-theme bg-card-alt p-0.5">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-lg bg-[#DC2626] transition-transform duration-300 ease-out ${
              mode === "split" ? "translate-x-full" : "translate-x-0"
            }`}
          />
          <button
            type="button"
            onClick={() => setMode("slider")}
            className={`relative z-10 inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold transition-colors ${
              mode === "slider" ? "text-white" : "text-muted hover:text-primary"
            }`}
          >
            <SlidersHorizontal className="h-3 w-3" />
            Slider
          </button>
          <button
            type="button"
            onClick={() => setMode("split")}
            className={`relative z-10 inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold transition-colors ${
              mode === "split" ? "text-white" : "text-muted hover:text-primary"
            }`}
          >
            <Columns2 className="h-3 w-3" />
            Split
          </button>
        </div>
      </div>

      {mode === "slider" ? (
        <div className="relative h-72 sm:h-80 w-full overflow-hidden select-none group">
          {/* Base Layer: After (Completed Proof) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={afterUrl}
            alt={`After repair at ${location}`}
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
          />

          {/* Top Clipped Layer: Before (Reported Damage) */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={beforeUrl}
              alt={`Before repair at ${location}`}
              draggable={false}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Floating Corner Badges */}
          <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-black/75 border border-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-red-200 backdrop-blur-sm">
            Before · Reported
          </span>
          <span className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-emerald-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-md">
            After · Proof
          </span>

          {/* Vertical Divider Line + Draggable Knob */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.65)]"
            style={{ left: `${sliderPos}%` }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#DC2626] text-white shadow-xl transition-transform duration-150 group-hover:scale-110">
              <MoveHorizontal className="h-4 w-4" />
            </div>
          </div>

          {/* Accessible Smooth Range Overlay (Supports Mouse, Touch & Keyboard) */}
          <input
            type="range"
            min={0}
            max={100}
            value={sliderPos}
            onChange={(e) => setSliderPos(Number(e.target.value))}
            aria-label={`Compare before and after repair photos for ${location}`}
            className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
          />

          {/* Quick Fullscreen Inspect Button */}
          {onOpenLightbox && (
            <button
              type="button"
              onClick={() =>
                onOpenLightbox(sliderPos >= 50 ? beforeUrl : afterUrl)
              }
              className="absolute bottom-3 right-3 z-30 inline-flex items-center gap-1 rounded-full bg-black/70 px-3 py-1.5 text-[10px] font-bold text-white backdrop-blur-sm hover:bg-[#DC2626] transition"
            >
              <Maximize2 className="h-3 w-3" />
              Zoom
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onOpenLightbox?.(beforeUrl)}
            className="group relative text-left overflow-hidden focus:outline-none border-b sm:border-b-0 sm:border-r border-theme"
          >
            <span className="absolute left-3 top-3 z-10 rounded-full bg-black/75 border border-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-red-200 backdrop-blur-sm">
              Before · Reported
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={beforeUrl}
              alt={`Before repair at ${location}`}
              className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </button>

          <button
            type="button"
            onClick={() => onOpenLightbox?.(afterUrl)}
            className="group relative text-left overflow-hidden focus:outline-none"
          >
            <span className="absolute left-3 top-3 z-10 rounded-full bg-emerald-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-md">
              After · Proof of Completion
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={afterUrl}
              alt={`Completed repair proof at ${location}`}
              className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </button>
        </div>
      )}
    </div>
  );
}
