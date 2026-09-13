"use client";

import type { AnalyticsEvent } from "./events";

export function track(event: AnalyticsEvent, properties?: Record<string, unknown>) {
  try {
    void fetch("/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, properties }),
      keepalive: true,
    });
  } catch {
    // Analytics must never block core functionality.
  }
}
