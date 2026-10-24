"use client";

import useEmblaCarousel from "embla-carousel-react";
import { cn } from "@/lib/utils";

/**
 * Horizontal, drag-to-scroll row (Embla) for tiles and cards. Items stay real links in DOM order,
 * so keyboard users tab through them and Embla scrolls the focused one into view.
 */
export function SwipeRail({
  children,
  label,
  className,
  gridClassName,
}: {
  children: React.ReactNode;
  label: string;
  className?: string;
  /** Optional grid layout for wider screens, e.g. "md:grid md:grid-cols-6", instead of a scrolling row. */
  gridClassName?: string;
}) {
  const [viewportRef] = useEmblaCarousel({ align: "start", dragFree: true, containScroll: "trimSnaps" });

  return (
    <div ref={viewportRef} className={cn("-mx-4 overflow-hidden px-4 md:mx-0 md:px-0", className)} role="region" aria-label={label}>
      <ul className={cn("flex gap-2.5", gridClassName)}>{children}</ul>
    </div>
  );
}
