"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

type Pose = "start" | "peak";

/**
 * Static single image when only one pose exists, or a start/peak toggle when both do (RepDB
 * only ever provides {start, peak} or {main} - never more than two). No animation between
 * poses, per design direction - clarity over cleverness for a mid-set glance.
 */
export function ExerciseHeroImage({
  peakUrl,
  startUrl,
  alt,
}: {
  peakUrl: string;
  startUrl?: string | null;
  alt: string;
}) {
  const [pose, setPose] = useState<Pose>("peak");
  const activeUrl = pose === "start" && startUrl ? startUrl : peakUrl;

  return (
    <div className="relative size-full bg-muted">
      <Image
        src={activeUrl}
        alt={alt}
        fill
        sizes="(min-width: 1024px) 768px, 100vw"
        priority
        // RepDB stills are square (512x512); the hero box is a wide landscape rectangle, so
        // `cover` would zoom in and crop the head/feet - `contain` always shows the full figure,
        // letterboxed against the muted surface behind it instead.
        className="object-contain"
      />

      {startUrl && (
        <div
          role="tablist"
          aria-label="Exercise pose"
          className="absolute right-3 top-3 z-10 inline-flex items-center gap-0.5 rounded-lg bg-black/40 p-0.5 backdrop-blur-sm"
        >
          {(
            [
              { value: "start", label: "Start position" },
              { value: "peak", label: "Peak position" },
            ] as const
          ).map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={pose === value}
              onClick={() => setPose(value)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                pose === value ? "bg-white text-foreground shadow-sm" : "text-white/80 hover:text-white"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
