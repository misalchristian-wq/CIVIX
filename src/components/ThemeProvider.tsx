"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  animationsEnabled: boolean;
  setAnimationsEnabled: (enabled: boolean) => void;
  toggleAnimations: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  setTheme: () => {},
  toggleTheme: () => {},
  animationsEnabled: true,
  setAnimationsEnabled: () => {},
  toggleAnimations: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [animationsEnabled, setAnimationsEnabledState] = useState<boolean>(true);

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

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        animationsEnabled,
        setAnimationsEnabled,
        toggleAnimations,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
