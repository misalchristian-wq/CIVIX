"use client";

import { useEffect, useState } from "react";
import { useTheme } from "./ThemeProvider";

export function AnimatedStatValue({ value }: { value: string | number }) {
  const { animationsEnabled } = useTheme();
  const strVal = String(value);
  const match = strVal.match(/^(\d+(?:\.\d+)?)(.*)$/);
  const numericTarget = match ? parseFloat(match[1]) : null;
  const suffix = match ? match[2] : "";
  const isFloat = match ? match[1].includes(".") : false;

  const [display, setDisplay] = useState<string>(strVal);

  useEffect(() => {
    if (!animationsEnabled || numericTarget === null || numericTarget === 0) {
      setDisplay(strVal);
      return;
    }

    let frameId: number;
    const duration = 680;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const current = numericTarget * eased;
      const formatted = isFloat
        ? current.toFixed(1)
        : String(Math.round(current));
      setDisplay(`${formatted}${suffix}`);

      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplay(strVal);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [animationsEnabled, numericTarget, suffix, isFloat, strVal]);

  return <>{display}</>;
}
