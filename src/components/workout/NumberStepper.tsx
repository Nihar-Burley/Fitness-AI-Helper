"use client";

import { useCallback, useRef } from "react";
import { Minus, Plus } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// Gym Mode is used one-handed, standing at a rack between sets - tap targets are sized
// generously and a press-and-hold repeats the adjustment so dialing in a working weight
// doesn't require dozens of individual taps.
const HOLD_REPEAT_DELAY_MS = 450;
const HOLD_REPEAT_INTERVAL_MS = 90;

export function NumberStepper({
  id,
  label,
  value,
  onChange,
  step,
  min = 0,
  decimals = 0,
  className,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  step: number;
  min?: number;
  decimals?: number;
  className?: string;
}) {
  const holdTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const clampAndRound = useCallback(
    (n: number) => Math.max(min, Number(n.toFixed(decimals))),
    [min, decimals]
  );

  const adjust = useCallback(
    (delta: number) => {
      const current = Number(value) || 0;
      onChange(String(clampAndRound(current + delta)));
    },
    [value, onChange, clampAndRound]
  );

  const stopHold = useCallback(() => {
    if (holdTimeout.current) clearTimeout(holdTimeout.current);
    if (holdInterval.current) clearInterval(holdInterval.current);
    holdTimeout.current = null;
    holdInterval.current = null;
  }, []);

  const startHold = useCallback(
    (delta: number) => {
      adjust(delta);
      holdTimeout.current = setTimeout(() => {
        holdInterval.current = setInterval(() => adjust(delta), HOLD_REPEAT_INTERVAL_MS);
      }, HOLD_REPEAT_DELAY_MS);
    },
    [adjust]
  );

  return (
    <div className={className}>
      <Label htmlFor={id} className="mb-1 text-xs text-muted-foreground">
        {label}
      </Label>
      <div className="flex h-14 items-stretch overflow-hidden rounded-lg border border-input bg-background shadow-xs">
        <button
          type="button"
          aria-label={`Decrease ${label.toLowerCase()}`}
          onPointerDown={() => startHold(-step)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          className="flex w-12 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground active:scale-95 active:bg-accent"
        >
          <Minus className="size-5" aria-hidden />
        </button>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "w-full min-w-0 flex-1 border-x border-input bg-transparent text-center text-xl font-semibold tabular-nums text-foreground outline-none",
            "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          )}
        />
        <button
          type="button"
          aria-label={`Increase ${label.toLowerCase()}`}
          onPointerDown={() => startHold(step)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          className="flex w-12 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground active:scale-95 active:bg-accent"
        >
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
