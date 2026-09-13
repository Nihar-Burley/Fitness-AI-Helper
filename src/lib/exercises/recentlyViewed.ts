"use client";

const KEY = "fgc-recent-exercises";
const MAX_ITEMS = 6;

export interface RecentExerciseEntry {
  slug: string;
  name: string;
  viewedAt: number;
}

export function recordRecentlyViewed(slug: string, name: string) {
  try {
    const existing = readRecentlyViewed().filter((e) => e.slug !== slug);
    const next = [{ slug, name, viewedAt: Date.now() }, ...existing].slice(0, MAX_ITEMS);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // localStorage unavailable (private mode, etc.) - recency is a convenience, not critical.
  }
}

export function readRecentlyViewed(): RecentExerciseEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as RecentExerciseEntry[];
  } catch {
    return [];
  }
}
