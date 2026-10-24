"use client";

import { useEffect } from "react";

/** Scrolls an element into view once after the page loads, e.g. alternatives when replacing. */
export function ScrollIntoViewOnLoad({ id }: { id: string }) {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [id]);
  return null;
}
