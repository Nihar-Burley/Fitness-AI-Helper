"use client";

import { useEffect } from "react";
import { recordRecentlyViewed } from "@/lib/exercises/recentlyViewed";
import { track } from "@/lib/analytics/track";

export function RecentlyViewedTracker({ slug, name }: { slug: string; name: string }) {
  useEffect(() => {
    recordRecentlyViewed(slug, name);
    track("exercise_viewed", { slug });
  }, [slug, name]);

  return null;
}
