"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

type ThemePref = "system" | "light" | "dark";

interface ThemeContextValue {
  theme: ThemePref;
  setTheme: (theme: ThemePref) => void;
  gymMode: boolean;
  setGymMode: (value: boolean) => void;
  toggleGymMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const THEME_KEY = "fgc-theme";
const GYM_MODE_KEY = "fgc-gym-mode";

function applyClasses(theme: ThemePref, gymMode: boolean) {
  const root = document.documentElement;
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = theme === "dark" || (theme === "system" && systemDark);

  root.classList.toggle("dark", isDark && !gymMode);
  root.classList.toggle("gym", gymMode);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePref>("system");
  const [gymMode, setGymModeState] = useState(false);

  useEffect(() => {
    const storedTheme = (localStorage.getItem(THEME_KEY) as ThemePref | null) ?? "system";
    const storedGym = localStorage.getItem(GYM_MODE_KEY) === "1";
    setThemeState(storedTheme);
    setGymModeState(storedGym);
    applyClasses(storedTheme, storedGym);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => applyClasses(storedTheme, storedGym);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);

  const setTheme = useCallback((next: ThemePref) => {
    setThemeState(next);
    localStorage.setItem(THEME_KEY, next);
    applyClasses(next, gymMode);
  }, [gymMode]);

  const setGymMode = useCallback((value: boolean) => {
    setGymModeState(value);
    localStorage.setItem(GYM_MODE_KEY, value ? "1" : "0");
    applyClasses(theme, value);
  }, [theme]);

  const toggleGymMode = useCallback(() => setGymMode(!gymMode), [gymMode, setGymMode]);

  const value = useMemo(
    () => ({ theme, setTheme, gymMode, setGymMode, toggleGymMode }),
    [theme, setTheme, gymMode, setGymMode, toggleGymMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
