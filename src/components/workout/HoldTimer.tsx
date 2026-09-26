"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/exercises/trackingType";
import { cn } from "@/lib/utils";

/**
 * Count-up stopwatch for timed holds (planks, dead hangs, wall sits): tap Start as the hold
 * begins and Stop when it ends, and the elapsed seconds fill the set's time field - no typing
 * with a phone in one hand mid-plank. Measured from wall-clock timestamps, not tick counts, so a
 * throttled background tab can't undercount the hold. When a target is given it buzzes once the
 * hold reaches it, so the user doesn't have to watch the screen mid-plank.
 */
export function HoldTimer({
  onStop,
  label = "hold",
  targetSeconds,
}: {
  onStop: (seconds: number) => void;
  /** What's being timed, for button text: "hold" (planks, stretches) or "session" (cardio). */
  label?: "hold" | "session";
  /** The low end of the prescribed time, in seconds. */
  targetSeconds?: number;
}) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (startedAt === null) return;
    intervalRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 250);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [startedAt]);

  const start = () => {
    setElapsed(0);
    setStartedAt(Date.now());
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(60);
  };

  const stop = () => {
    if (startedAt === null) return;
    const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    setStartedAt(null);
    setElapsed(seconds);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate([80, 60, 80]);
    onStop(seconds);
  };

  const running = startedAt !== null;
  const hasTarget = Boolean(targetSeconds && targetSeconds > 0);
  const targetReached = hasTarget && elapsed >= targetSeconds!;

  // One buzz as the hold crosses its target - keyed on the crossing, not every tick after it.
  useEffect(() => {
    if (running && targetReached && typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([200, 100, 200]);
    }
  }, [running, targetReached]);

  return (
    <div>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant={running ? "destructive" : "secondary"}
          className="flex-1"
          onClick={running ? stop : start}
          aria-label={running ? `Stop ${label} timer` : `Start ${label} timer`}
        >
          {running ? <Square /> : <Play />}
          {running ? `Stop ${label}` : `Start ${label} timer`}
        </Button>
        <span
          className="min-w-16 text-right text-2xl font-bold tabular-nums text-foreground"
          role="timer"
          aria-live={running ? "off" : "polite"}
          aria-label={`${label === "hold" ? "Hold" : "Session"} time ${formatDuration(elapsed)}`}
        >
          {formatDuration(elapsed)}
        </span>
      </div>
      {hasTarget && (
        <div className="mt-2" aria-hidden>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full rounded-full transition-[width] duration-300", targetReached ? "bg-success" : "bg-primary")}
              style={{ width: `${Math.min(100, (elapsed / targetSeconds!) * 100)}%` }}
            />
          </div>
          <p className={cn("mt-1 text-xs font-medium", targetReached ? "text-success" : "text-muted-foreground")}>
            {targetReached ? "Target reached - keep going or stop" : `Target ${formatDuration(targetSeconds!)}`}
          </p>
        </div>
      )}
    </div>
  );
}
