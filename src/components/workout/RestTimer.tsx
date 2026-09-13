"use client";

import { Pause, Play, Plus, SkipForward } from "lucide-react";

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function RestTimer({
  remaining,
  total,
  paused,
  onTogglePause,
  onAdd30,
  onSkip,
}: {
  remaining: number;
  total: number;
  paused: boolean;
  onTogglePause: () => void;
  onAdd30: () => void;
  onSkip: () => void;
}) {
  const progress = total > 0 ? Math.max(0, Math.min(1, 1 - remaining / total)) : 0;

  return (
    <div
      role="timer"
      aria-live="polite"
      className="rounded-xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-900 dark:bg-orange-950/30 gym:border-amber-900 gym:bg-neutral-900"
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-orange-700 dark:text-orange-400 gym:text-amber-400">
          Rest
        </p>
        <p className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white gym:text-white">
          {formatTime(remaining)}
        </p>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-orange-200 dark:bg-orange-900/50 gym:bg-neutral-800">
        <div
          className="h-full rounded-full bg-orange-600 transition-[width] duration-1000 ease-linear gym:bg-amber-400"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <div className="mt-3 flex gap-2">
        <button
          onClick={onTogglePause}
          aria-label={paused ? "Resume rest timer" : "Pause rest timer"}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white py-2.5 text-sm font-medium text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200 gym:bg-neutral-800 gym:text-white"
        >
          {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
          {paused ? "Resume" : "Pause"}
        </button>
        <button
          onClick={onAdd30}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white py-2.5 text-sm font-medium text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200 gym:bg-neutral-800 gym:text-white"
        >
          <Plus className="size-4" aria-hidden />
          30s
        </button>
        <button
          onClick={onSkip}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white py-2.5 text-sm font-medium text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200 gym:bg-neutral-800 gym:text-white"
        >
          <SkipForward className="size-4" aria-hidden />
          Skip
        </button>
      </div>
    </div>
  );
}
