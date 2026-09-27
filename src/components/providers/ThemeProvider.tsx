"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

type ThemePref = "system" | "light" | "dark";
export type AccentColor = "teal" | "blue" | "orange";
export const ACCENT_COLORS: AccentColor[] = ["teal", "blue", "orange"];

interface ThemeContextValue {
  theme: ThemePref;
  setTheme: (theme: ThemePref) => void;
  accent: AccentColor;
  setAccent: (accent: AccentColor) => void;
  /** Gym Mode only changes the active-workout screen (extra-dark, bigger controls). */
  gymMode: boolean;
  setGymMode: (value: boolean) => void;
  toggleGymMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

// Keep in sync with ThemeScript.
const THEME_KEY = "fgc-theme";
const ACCENT_KEY = "fgc-accent";
const GYM_MODE_KEY = "fgc-gym-mode";

function isAccent(value: string | null): value is AccentColor {
  return value !== null && (ACCENT_COLORS as string[]).includes(value);
}

function applyTheme(theme: ThemePref) {
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = theme === "dark" || (theme === "system" && systemDark);
  const root = document.documentElement;
  root.classList.toggle("dark", isDark);
  // Gym Mode used to be a site-wide class; it is now scoped to the workout screen.
  root.classList.remove("gym");
}

function applyAccent(accent: AccentColor) {
  document.documentElement.setAttribute("data-accent", accent);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePref>("system");
  const [accent, setAccentState] = useState<AccentColor>("teal");
  const [gymMode, setGymModeState] = useState(false);

  useEffect(() => {
    const storedTheme = (localStorage.getItem(THEME_KEY) as ThemePref | null) ?? "system";
    const storedAccent = localStorage.getItem(ACCENT_KEY);
    // Reading persisted preferences on mount is the one place this state can come from.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setThemeState(storedTheme);
    setAccentState(isAccent(storedAccent) ? storedAccent : "teal");
    setGymModeState(localStorage.getItem(GYM_MODE_KEY) === "1");
    applyTheme(storedTheme);
  }, []);

  useEffect(() => {
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => applyTheme("system");
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [theme]);

  const setTheme = useCallback((next: ThemePref) => {
    setThemeState(next);
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  }, []);

  const setAccent = useCallback((next: AccentColor) => {
    setAccentState(next);
    localStorage.setItem(ACCENT_KEY, next);
    applyAccent(next);
  }, []);

  const setGymMode = useCallback((value: boolean) => {
    setGymModeState(value);
    localStorage.setItem(GYM_MODE_KEY, value ? "1" : "0");
  }, []);

  const toggleGymMode = useCallback(() => setGymMode(!gymMode), [gymMode, setGymMode]);

  const value = useMemo(
    () => ({ theme, setTheme, accent, setAccent, gymMode, setGymMode, toggleGymMode }),
    [theme, setTheme, accent, setAccent, gymMode, setGymMode, toggleGymMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
