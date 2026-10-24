import type { LucideIcon } from "lucide-react";
import { Home, Dumbbell, ClipboardList, TrendingUp, User } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** Desktop top bar. Profile lives in the account menu. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/exercises", label: "Exercises", icon: Dumbbell },
  { href: "/workouts", label: "Workouts", icon: ClipboardList },
  { href: "/progress", label: "Progress", icon: TrendingUp },
];

/** Phone dock: two tabs either side of the raised Start button, which also leads to Workouts. */
export const DOCK_LEFT: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/exercises", label: "Exercises", icon: Dumbbell },
];
export const DOCK_RIGHT: NavItem[] = [
  { href: "/progress", label: "Progress", icon: TrendingUp },
  { href: "/profile", label: "You", icon: User },
];

/** Signed-out visitors: only pages they can open without an account (PRD 8), plus sign-in. */
export const GUEST_NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/exercises", label: "Exercises", icon: Dumbbell },
  { href: "/workouts/templates", label: "Plans", icon: ClipboardList },
];
export const GUEST_DOCK_RIGHT: NavItem[] = [
  { href: "/workouts/templates", label: "Plans", icon: ClipboardList },
  { href: "/login", label: "Sign in", icon: User },
];

export function isNavActive(href: string, pathname: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
