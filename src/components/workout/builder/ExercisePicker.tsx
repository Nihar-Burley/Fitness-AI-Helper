"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Check, Dumbbell, Loader2, Plus, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/ui/search-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { EQUIPMENT_LABELS, MUSCLE_LABELS, QUICK_MUSCLE_CATEGORIES } from "@/lib/exercises/taxonomy";
import type { ExerciseCardData } from "@/components/exercise/ExerciseCard";
import { cn } from "@/lib/utils";
import { ResponsiveSheet } from "./ResponsiveSheet";

export type PickerMode = { kind: "add" } | { kind: "swap"; name: string };

type Load = { state: "loading" } | { state: "error" } | { state: "ready"; items: ExerciseCardData[]; total: number };

/**
 * Library search for the builder: search, muscle chips, results with pictures. "Add" mode stays
 * open so several exercises can be added ("Done · 2 added"); "Swap" mode closes after one pick.
 */
export function ExercisePicker({
  open,
  onOpenChange,
  mode,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: PickerMode;
  /** Resolves true when the exercise was added or swapped in. */
  onPick: (exercise: ExerciseCardData) => Promise<boolean>;
}) {
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<string | null>(null);
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [retry, setRetry] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [added, setAdded] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const handle = setTimeout(() => {
      setLoad({ state: "loading" });
      const sp = new URLSearchParams({ pageSize: "20" });
      if (query.trim()) sp.set("q", query.trim());
      QUICK_MUSCLE_CATEGORIES.find((c) => c.label === muscle)?.muscles.forEach((m) => sp.append("muscle", m));
      fetch(`/api/exercises?${sp.toString()}`, { signal: controller.signal })
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.json() as Promise<{ items: ExerciseCardData[]; total: number }>;
        })
        .then((data) => setLoad({ state: "ready", items: data.items ?? [], total: data.total ?? 0 }))
        .catch((error: unknown) => {
          if ((error as Error).name !== "AbortError") setLoad({ state: "error" });
        });
    }, 250);
    return () => {
      clearTimeout(handle);
      controller.abort();
    };
  }, [open, query, muscle, retry]);

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setQuery("");
      setMuscle(null);
      setAdded([]);
    }
    onOpenChange(next);
  };

  const pick = async (exercise: ExerciseCardData) => {
    setBusyId(exercise.id);
    const ok = await onPick(exercise);
    setBusyId(null);
    if (!ok) return;
    if (mode.kind === "swap") handleOpenChange(false);
    else setAdded((current) => [...current, exercise.id]);
  };

  const swap = mode.kind === "swap";

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={handleOpenChange}
      title={swap ? `Swap ${mode.name}` : "Add exercises"}
      description={swap ? "Pick the exercise to use instead." : "Search the library and add exercises to this workout."}
      headerAction={
        swap ? undefined : (
          <Button size="sm" className="h-10 rounded-xl" onClick={() => handleOpenChange(false)}>
            {added.length > 0 ? `Done · ${added.length} added` : "Done"}
          </Button>
        )
      }
      className="sm:h-[80vh]"
    >
      <div className="flex flex-col gap-3 pb-2">
        <SearchBar
          aria-label="Search exercises"
          placeholder="Search exercises"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery("")}
        />
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Muscle">
          {[null, ...QUICK_MUSCLE_CATEGORIES.map((c) => c.label)].map((label) => {
            const active = muscle === label;
            return (
              <button
                key={label ?? "all"}
                type="button"
                aria-pressed={active}
                onClick={() => setMuscle(label)}
                className={cn(
                  "h-[34px] shrink-0 rounded-full border px-3 text-[13px] font-bold transition-colors",
                  active ? "border-transparent bg-primary text-primary-foreground" : "bg-card hover:border-muted-foreground"
                )}
              >
                {label ?? "All"}
              </button>
            );
          })}
        </div>

        {load.state === "loading" && (
          <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading exercises">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-14 rounded-xl" />
            ))}
          </div>
        )}
        {load.state === "error" && (
          <div className="flex flex-col items-start gap-2 rounded-2xl bg-muted p-4 text-sm">
            <p>Couldn&rsquo;t load exercises. Check your connection.</p>
            <Button size="sm" variant="secondary" onClick={() => setRetry((n) => n + 1)}>
              <RotateCcw /> Try again
            </Button>
          </div>
        )}
        {load.state === "ready" && (
          <>
            <p className="text-[13px] tabular-nums text-muted-foreground" aria-live="polite">
              {load.total === 0 ? "No exercises match." : `${load.total} ${load.total === 1 ? "result" : "results"}`}
            </p>
            <ul className="flex flex-col">
              {load.items.map((exercise) => {
                const isAdded = added.includes(exercise.id);
                const busy = busyId === exercise.id;
                const imageUrl = exercise.media?.[0]?.url;
                return (
                  <li key={exercise.id} className="grid grid-cols-[48px_1fr_auto] items-center gap-3 border-b py-[7px] last:border-b-0">
                    <span className="relative flex size-12 items-center justify-center overflow-hidden rounded-xl bg-media text-media-foreground">
                      {imageUrl ? (
                        <Image src={imageUrl} alt="" fill sizes="48px" className="object-contain" />
                      ) : (
                        <Dumbbell aria-hidden className="size-5 opacity-60" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[14.5px] font-bold">{exercise.name}</span>
                      <span className="block truncate text-[12.5px] text-muted-foreground">
                        {MUSCLE_LABELS[exercise.primaryMuscle]} · {EQUIPMENT_LABELS[exercise.equipment[0] ?? "OTHER"]}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void pick(exercise)}
                      disabled={isAdded || busyId !== null}
                      aria-label={`${swap ? "Swap to" : isAdded ? "Added" : "Add"} ${exercise.name}`}
                      className={cn(
                        "inline-flex h-9 items-center gap-1 rounded-xl px-3 text-[13.5px] font-bold transition-colors disabled:cursor-default",
                        isAdded ? "bg-primary text-primary-foreground" : "bg-primary-soft text-primary hover:brightness-95"
                      )}
                    >
                      {busy ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                      ) : isAdded ? (
                        <Check className="size-4" aria-hidden />
                      ) : swap ? null : (
                        <Plus className="size-4" aria-hidden />
                      )}
                      {swap ? "Swap" : isAdded ? "Added" : "Add"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </ResponsiveSheet>
  );
}
