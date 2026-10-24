"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";

const HOLD_DELAY_MS = 450;
const HOLD_INTERVAL_MS = 90;

function clamp(n: number, min: number, max: number, decimals: number) {
  const rounded = Number(n.toFixed(decimals));
  return Math.min(max, Math.max(min, rounded));
}

/**
 * Number with − and + (redesign round 5): tap, or press and hold to repeat. The middle is a text
 * field for typing an exact value; it commits on blur or Enter. `value` null means "not set"
 * (only when `optional`), shown as an empty field.
 */
export function Stepper({
  label,
  value,
  onChange,
  step,
  min,
  max,
  decimals = 0,
  optional = false,
  name,
}: {
  label: string;
  /** Short name for the − and + buttons ("Less rest", "More sets"); defaults to the label. */
  name?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  step: number;
  min: number;
  max: number;
  decimals?: number;
  optional?: boolean;
}) {
  const id = useId();
  // Text the person is typing; null while not editing, so the field always shows the saved value.
  const [draft, setDraft] = useState<string | null>(null);
  const valueRef = useRef(value);
  const held = useRef(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const interval = useRef<ReturnType<typeof setInterval> | null>(null);
  const shown = draft ?? (value == null ? "" : String(value));
  const buttonName = name ?? label.toLowerCase();

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const bump = useCallback(
    (delta: number) => {
      const base = valueRef.current ?? (delta > 0 ? min - delta + step : min);
      const next = clamp(base + delta, min, max, decimals);
      valueRef.current = next;
      onChange(next);
    },
    [min, max, step, decimals, onChange]
  );

  const stop = useCallback(() => {
    if (timeout.current) clearTimeout(timeout.current);
    if (interval.current) clearInterval(interval.current);
    timeout.current = null;
    interval.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const startHold = (delta: number) => {
    stop();
    held.current = false;
    timeout.current = setTimeout(() => {
      held.current = true;
      interval.current = setInterval(() => bump(delta), HOLD_INTERVAL_MS);
    }, HOLD_DELAY_MS);
  };

  const commit = () => {
    const trimmed = (draft ?? "").trim();
    setDraft(null);
    if (draft === null) return;
    if (trimmed === "") {
      if (optional && value !== null) onChange(null);
      return;
    }
    const parsed = Number(trimmed.replace(",", "."));
    if (!Number.isFinite(parsed)) return;
    const next = clamp(parsed, min, max, decimals);
    if (next !== value) onChange(next);
  };

  // A long press already stepped on its own; skip the click that ends it.
  const tap = (delta: number) => {
    if (held.current) {
      held.current = false;
      return;
    }
    bump(delta);
  };

  const button =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-card text-foreground shadow-card transition-transform active:scale-95 disabled:opacity-40 lg:w-10";

  return (
    <div className="grid min-w-0 gap-1">
      <label htmlFor={id} className="text-xs font-bold text-muted-foreground">
        {label}
      </label>
      <div className="flex h-11 items-center gap-1 rounded-[14px] bg-secondary px-[3px]">
        <button
          type="button"
          className={button}
          aria-label={`Less ${buttonName}`}
          disabled={value != null && value <= min}
          // Click covers keyboard and single taps; pointer down/up adds press-and-hold repeat.
          onClick={() => tap(-step)}
          onPointerDown={() => startHold(-step)}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
        >
          <Minus className="size-4" aria-hidden />
        </button>
        <input
          id={id}
          inputMode={decimals > 0 ? "decimal" : "numeric"}
          value={shown}
          onFocus={() => setDraft(shown)}
          placeholder={optional ? "–" : undefined}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className="h-full w-full min-w-0 flex-1 bg-transparent text-center font-heading text-base font-bold tabular-nums outline-none placeholder:text-muted-foreground focus-visible:rounded-[10px] focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button
          type="button"
          className={button}
          aria-label={`More ${buttonName}`}
          disabled={value != null && value >= max}
          onClick={() => tap(step)}
          onPointerDown={() => startHold(step)}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
        >
          <Plus className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
