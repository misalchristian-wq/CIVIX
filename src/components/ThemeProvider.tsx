"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";
export type FontSizeMode = "normal" | "large" | "xlarge";

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  animationsEnabled: boolean;
  setAnimationsEnabled: (enabled: boolean) => void;
  toggleAnimations: () => void;
  fontSize: FontSizeMode;
  setFontSize: (size: FontSizeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  setTheme: () => {},
  toggleTheme: () => {},
  animationsEnabled: true,
  setAnimationsEnabled: () => {},
  toggleAnimations: () => {},
  fontSize: "normal",
  setFontSize: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [animationsEnabled, setAnimationsEnabledState] = useState<boolean>(true);
  const [fontSize, setFontSizeState] = useState<FontSizeMode>("normal");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(
      "civix-theme"
    ) as ThemeMode | null;
    const initialTheme: ThemeMode =
      savedTheme === "dark" || savedTheme === "light" ? savedTheme : "light";
    setThemeState(initialTheme);
    document.documentElement.dataset.theme = initialTheme;

    const savedMotion = window.localStorage.getItem("civix-animations");
    let initialMotion = true;
    if (savedMotion === "off") {
      initialMotion = false;
    } else if (savedMotion === "on") {
      initialMotion = true;
    } else if (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      initialMotion = false;
    }

    setAnimationsEnabledState(initialMotion);
    document.documentElement.dataset.motion = initialMotion ? "on" : "off";

    const savedFont = window.localStorage.getItem(
      "civix-font-size"
    ) as FontSizeMode | null;
    const initialFont: FontSizeMode =
      savedFont === "large" || savedFont === "xlarge" || savedFont === "normal"
        ? savedFont
        : "normal";
    setFontSizeState(initialFont);
    document.documentElement.dataset.fontSize = initialFont;
  }, []);

  function setTheme(mode: ThemeMode) {
    setThemeState(mode);
    window.localStorage.setItem("civix-theme", mode);
    document.documentElement.dataset.theme = mode;
  }

  function toggleTheme() {
    setTheme(theme === "light" ? "dark" : "light");
  }

  function setAnimationsEnabled(enabled: boolean) {
    setAnimationsEnabledState(enabled);
    window.localStorage.setItem("civix-animations", enabled ? "on" : "off");
    document.documentElement.dataset.motion = enabled ? "on" : "off";
  }

  function toggleAnimations() {
    setAnimationsEnabled(!animationsEnabled);
  }

  function setFontSize(size: FontSizeMode) {
    setFontSizeState(size);
    window.localStorage.setItem("civix-font-size", size);
    document.documentElement.dataset.fontSize = size;
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        animationsEnabled,
        setAnimationsEnabled,
        toggleAnimations,
        fontSize,
        setFontSize,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
