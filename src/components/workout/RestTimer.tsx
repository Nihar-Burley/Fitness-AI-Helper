"use client";

import { Pause, Play, Plus, SkipForward } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
  const progress = total > 0 ? Math.max(0, Math.min(100, (1 - remaining / total) * 100)) : 0;
  const done = remaining <= 0;

  return (
    <div
      role="timer"
      aria-live="polite"
      className={cn(
        "rounded-xl border p-4 transition-colors",
        done ? "border-success/30 bg-success/10" : "border-primary/25 bg-primary/10"
      )}
    >
      <div className="flex items-center justify-between">
        <p className={cn("text-xs font-semibold uppercase tracking-wide", done ? "text-success" : "text-primary")}>
          {done ? "Rest complete" : "Rest"}
        </p>
        <p className="text-3xl font-bold tabular-nums text-foreground">{formatTime(remaining)}</p>
      </div>
      <Progress value={progress} className="mt-2 h-1.5 bg-primary/15" />
      <div className="mt-3 flex gap-2">
        <Button
          variant="secondary"
          onClick={onTogglePause}
          aria-label={paused ? "Resume rest timer" : "Pause rest timer"}
          className="flex-1"
        >
          {paused ? <Play /> : <Pause />}
          {paused ? "Resume" : "Pause"}
        </Button>
        <Button variant="secondary" onClick={onAdd30} className="flex-1">
          <Plus />
          30s
        </Button>
        <Button variant="secondary" onClick={onSkip} className="flex-1">
          <SkipForward />
          Skip
        </Button>
      </div>
    </div>
  );
}
