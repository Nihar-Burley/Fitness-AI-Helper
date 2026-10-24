"use client";

import { Loader2, Pencil, Play, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const heroButton =
  "flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-primary-foreground text-[15px] font-extrabold text-primary transition-transform active:scale-[0.98] disabled:opacity-70";

/**
 * Coloured panel at the top of the builder (redesign round 5, design C), same look as Home's
 * TodayHero: origin and repeat days, Rename, name, size, and the one main action.
 */
export function BuilderHero({
  eyebrow,
  name,
  summary,
  empty,
  starting,
  onStart,
  onAdd,
  onRename,
  large = false,
}: {
  eyebrow: string;
  name: string;
  summary: string;
  /** No exercises yet: the main action adds some instead of starting. */
  empty: boolean;
  starting: boolean;
  onStart: () => void;
  onAdd: () => void;
  onRename: () => void;
  /** Desktop size. */
  large?: boolean;
}) {
  return (
    <section
      aria-label="Workout"
      className={cn("relative isolate overflow-hidden rounded-2xl bg-primary px-[18px] py-4 text-primary-foreground", large && "px-[18px] py-[18px]")}
    >
      <span aria-hidden className="pointer-events-none absolute -right-[70px] -top-[70px] -z-10 size-[220px] rounded-full border-[34px] border-current opacity-[0.08]" />
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-[13px] font-bold opacity-85">{eyebrow}</p>
        <button
          type="button"
          onClick={onRename}
          className="flex shrink-0 items-center gap-1 rounded-md text-[13px] font-bold opacity-90 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        >
          <Pencil className="size-3.5" aria-hidden />
          Rename
        </button>
      </div>
      <h1 className={cn("mt-1 break-words font-heading font-bold leading-tight tracking-tight", large ? "text-[30px]" : "text-2xl")}>{name}</h1>
      <p className="mt-1 text-[13.5px] tabular-nums opacity-90">{summary}</p>
      <div className="mt-3">
        {empty ? (
          <button type="button" onClick={onAdd} className={heroButton}>
            <Plus className="size-4" aria-hidden />
            Add exercises
          </button>
        ) : (
          <button type="button" onClick={onStart} disabled={starting} className={heroButton}>
            {starting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Play className="size-4 fill-current" aria-hidden />}
            {starting ? "Starting..." : "Start workout"}
          </button>
        )}
      </div>
    </section>
  );
}
