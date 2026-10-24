"use client";

import { useEffect, useId, useState } from "react";
import Image from "next/image";
import { Dumbbell, Loader2, Trash2 } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { TRACKING_FIELDS } from "@/lib/exercises/trackingType";
import { TARGET_AMOUNT_MAX } from "@/lib/validation/workouts";
import type { Alternative, BuilderExercise } from "@/lib/workouts/builder";
import { cn } from "@/lib/utils";
import { Stepper } from "./Stepper";

export type PrescriptionPatch = Partial<
  Pick<BuilderExercise, "targetSets" | "targetRepMin" | "targetRepMax" | "targetWeight" | "restSeconds" | "notes">
>;

const AMOUNT_LABEL = { reps: "Reps", sec: "Seconds", m: "Metres", min: "Minutes" } as const;

type AltLoad = { state: "loading" } | { state: "error" } | { state: "ready"; items: Alternative[] };

// Suggestions don't change while the page is open; keep them per exercise.
const alternativesCache = new Map<string, Alternative[]>();

export function ExercisePicture({ url, className }: { url: string | null; className?: string }) {
  return (
    <span className={cn("relative flex shrink-0 items-center justify-center overflow-hidden bg-media text-media-foreground", className)}>
      {url ? <Image src={url} alt="" fill sizes="64px" className="object-contain" /> : <Dumbbell aria-hidden className="size-1/3 opacity-60" />}
    </span>
  );
}

/**
 * One exercise's settings (redesign round 5, design C): sets, rest and target range with + and −,
 * then weight and notes (kept features the mockup didn't show), "Swap for" suggestions, and Remove.
 * Every change is handed straight to `onChange`; the builder saves it.
 */
export function ExerciseControls({
  exercise,
  onChange,
  onSwap,
  onSearchAll,
  onRemove,
  swappingId,
}: {
  exercise: BuilderExercise;
  onChange: (patch: PrescriptionPatch) => void;
  onSwap: (alternative: Alternative) => void;
  onSearchAll: () => void;
  onRemove: () => void;
  /** Alternative currently being swapped in. */
  swappingId: string | null;
}) {
  const notesId = useId();
  const fields = TRACKING_FIELDS[exercise.trackingType];
  const cached = alternativesCache.get(exercise.exerciseId);
  const [alts, setAlts] = useState<AltLoad>(cached ? { state: "ready", items: cached } : { state: "loading" });
  const [altsFor, setAltsFor] = useState(exercise.exerciseId);
  const [notes, setNotes] = useState<string | null>(null);

  // Swapping changes the exercise under this panel: show its own suggestions.
  if (altsFor !== exercise.exerciseId) {
    setAltsFor(exercise.exerciseId);
    const next = alternativesCache.get(exercise.exerciseId);
    setAlts(next ? { state: "ready", items: next } : { state: "loading" });
  }

  useEffect(() => {
    if (alternativesCache.has(exercise.exerciseId)) return;
    const controller = new AbortController();
    fetch(`/api/exercises/alternatives?id=${encodeURIComponent(exercise.exerciseId)}`, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<{ alternatives: Alternative[] }>;
      })
      .then(({ alternatives }) => {
        alternativesCache.set(exercise.exerciseId, alternatives);
        setAlts({ state: "ready", items: alternatives });
      })
      .catch((error: unknown) => {
        if ((error as Error).name !== "AbortError") setAlts({ state: "error" });
      });
    return () => controller.abort();
  }, [exercise.exerciseId]);

  const amount = AMOUNT_LABEL[fields.amountUnit];
  const amountMax = Math.min(fields.targetLimit, TARGET_AMOUNT_MAX);
  const shownNotes = notes ?? exercise.notes ?? "";

  const setFrom = (value: number | null) => {
    if (value == null) return;
    onChange(value > exercise.targetRepMax ? { targetRepMin: value, targetRepMax: value } : { targetRepMin: value });
  };
  const setTo = (value: number | null) => {
    if (value == null) return;
    onChange(value < exercise.targetRepMin ? { targetRepMin: value, targetRepMax: value } : { targetRepMax: value });
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-[64px_1fr] items-center gap-3">
        <ExercisePicture url={exercise.imageUrl} className="size-16 rounded-[14px]" />
        <div className="min-w-0">
          <h2 className="font-heading text-[19px] font-semibold leading-tight">{exercise.name}</h2>
          <p className="text-[13px] tabular-nums text-muted-foreground">
            {exercise.muscle} · {exercise.lastTime ? `Last: ${exercise.lastTime}` : "Not done yet"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
        <Stepper label="Sets" value={exercise.targetSets} onChange={(v) => v != null && onChange({ targetSets: v })} step={1} min={1} max={20} />
        <Stepper label="Rest, sec" name="rest" value={exercise.restSeconds} onChange={(v) => v != null && onChange({ restSeconds: v })} step={15} min={0} max={900} />
        <Stepper
          label={`${amount}, from`}
          name={`${amount.toLowerCase()}, lowest`}
          value={exercise.targetRepMin}
          onChange={setFrom}
          step={fields.amountStep}
          min={1}
          max={amountMax}
          decimals={fields.amountDecimals}
        />
        <Stepper
          label="to"
          name={`${amount.toLowerCase()}, highest`}
          value={exercise.targetRepMax}
          onChange={setTo}
          step={fields.amountStep}
          min={1}
          max={amountMax}
          decimals={fields.amountDecimals}
        />
        {fields.loadField === "weight" && (
          <Stepper
            label={`${fields.loadLabel.replace(" (kg)", "")}, kg`}
            name={fields.loadLabel.replace(" (kg)", "").toLowerCase()}
            value={exercise.targetWeight}
            onChange={(v) => onChange({ targetWeight: v })}
            step={2.5}
            min={0}
            max={2000}
            decimals={2}
            optional
          />
        )}
      </div>

      <div className="grid gap-1">
        <label htmlFor={notesId} className="text-xs font-bold text-muted-foreground">
          Notes
        </label>
        <textarea
          id={notesId}
          rows={2}
          maxLength={300}
          value={shownNotes}
          placeholder="e.g. seat on 4, slow on the way down"
          onFocus={() => setNotes(shownNotes)}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => {
            const next = (notes ?? "").trim() || null;
            setNotes(null);
            if (next !== (exercise.notes ?? null)) onChange({ notes: next });
          }}
          className="resize-none rounded-[14px] border bg-background px-3.5 py-2.5 text-[14.5px] outline-none placeholder:text-muted-foreground focus-visible:border-primary"
        />
      </div>

      <div className="flex items-baseline justify-between">
        <h3 className="font-heading text-base font-semibold">Swap for</h3>
        <button type="button" onClick={onSearchAll} className="rounded-md text-sm font-bold text-primary hover:underline hover:underline-offset-4">
          Search all
        </button>
      </div>
      {alts.state === "loading" && (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading suggestions">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-12 rounded-xl" />
          ))}
        </div>
      )}
      {alts.state === "error" && <p className="text-sm text-muted-foreground">Couldn&rsquo;t load suggestions. Use Search all instead.</p>}
      {alts.state === "ready" && alts.items.length === 0 && (
        <p className="text-sm text-muted-foreground">No suggestions for this one. Use Search all to pick any exercise.</p>
      )}
      {alts.state === "ready" && alts.items.length > 0 && (
        <ul className="flex flex-col">
          {alts.items.map((alt) => (
            <li key={alt.id} className="grid grid-cols-[48px_1fr_auto] items-center gap-3 border-b py-[7px] last:border-b-0">
              <ExercisePicture url={alt.imageUrl} className="size-12 rounded-xl" />
              <span className="min-w-0">
                <span className="block truncate text-[14.5px] font-bold">{alt.name}</span>
                <span className="block truncate text-[12.5px] text-muted-foreground">{alt.meta}</span>
              </span>
              <button
                type="button"
                onClick={() => onSwap(alt)}
                disabled={swappingId !== null}
                aria-label={`Swap to ${alt.name}`}
                className="inline-flex h-9 items-center gap-1 rounded-xl bg-primary-soft px-3 text-[13.5px] font-bold text-primary hover:brightness-95 disabled:opacity-60"
              >
                {swappingId === alt.id && <Loader2 className="size-4 animate-spin" aria-hidden />}
                Swap
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={onRemove}
        className="flex h-11 items-center justify-center gap-2 rounded-xl bg-destructive-soft text-[14.5px] font-bold text-destructive transition-colors hover:brightness-95"
      >
        <Trash2 className="size-4" aria-hidden />
        Remove from this workout
      </button>
    </div>
  );
}
