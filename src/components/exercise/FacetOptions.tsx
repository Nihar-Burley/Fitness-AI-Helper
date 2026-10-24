"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FacetOption<T extends string> {
  value: T;
  label: string;
  count: number;
}

/**
 * Multi-select list of filter options, each with its live count. Options that would return
 * nothing are disabled (unless already selected, so they can still be turned off).
 */
export function FacetOptionList<T extends string>({
  options,
  selected,
  onToggle,
  columns = 1,
  label,
}: {
  options: FacetOption<T>[];
  selected: readonly T[];
  onToggle: (value: T) => void;
  columns?: 1 | 2;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("grid gap-0.5", columns === 2 && "grid-cols-2 gap-x-3")}>
      {options.map((option) => {
        const checked = selected.includes(option.value);
        const disabled = !checked && option.count === 0;
        return (
          <button
            key={option.value}
            type="button"
            role="checkbox"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => onToggle(option.value)}
            className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 text-left text-[14.5px] font-semibold transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span
              aria-hidden
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors",
                checked ? "border-primary bg-primary text-primary-foreground" : "border-chart-muted"
              )}
            >
              {checked && <Check className="size-3.5" strokeWidth={3} />}
            </span>
            <span className="min-w-0 flex-1 truncate">{option.label}</span>
            <span className="text-[13px] font-semibold tabular-nums text-muted-foreground">{option.count}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Single-choice segmented control (e.g. Push / Pull / Legs); tapping the active option clears it. */
export function FacetSegments<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: FacetOption<T>[];
  value: T | undefined;
  onChange: (value: T | undefined) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-[14px] bg-secondary p-1">
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? undefined : option.value)}
            className={cn(
              "flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-[11px] px-2 text-sm font-bold transition-colors",
              active ? "bg-card text-foreground shadow-[0_1px_3px_rgb(0_0_0/0.1)]" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}
            <span className="text-xs font-semibold tabular-nums opacity-70">{option.count}</span>
          </button>
        );
      })}
    </div>
  );
}
