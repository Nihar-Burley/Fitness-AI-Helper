"use client";

import NumberFlow from "@number-flow/react";

function Figure({ value, label, highlight }: { value: number; label: string; highlight?: boolean }) {
  return (
    <div>
      <NumberFlow
        value={value}
        locales="en-GB"
        className={highlight ? "font-heading text-[28px] font-bold leading-none text-highlight" : "font-heading text-[28px] font-bold leading-none"}
      />
      <p className="mt-1 text-[12.5px] text-muted-foreground">{label}</p>
    </div>
  );
}

/** The three 30-day totals; NumberFlow rolls digits when a value changes (e.g. after a sync). */
export function SnapshotFigures({ volume, workouts, prs }: { volume: number; workouts: number; prs: number }) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-3">
      <Figure value={volume} label="kg lifted" />
      <Figure value={workouts} label={workouts === 1 ? "workout" : "workouts"} />
      <Figure value={prs} label={prs === 1 ? "personal best" : "personal bests"} highlight={prs > 0} />
    </div>
  );
}
