"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { arrayMove } from "@dnd-kit/sortable";
import { AlertCircle, Check, ChevronLeft, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { ExerciseCardData } from "@/components/exercise/ExerciseCard";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { useStartWorkout } from "@/lib/hooks/useStartWorkout";
import type { Alternative, BuilderExercise, BuilderWorkout } from "@/lib/workouts/builder";
import { builderSummary, repeatLabel } from "@/lib/workouts/labels";
import { cn } from "@/lib/utils";
import { ScheduleWeekdaysPicker } from "../ScheduleWeekdaysPicker";
import { BuilderHero } from "./BuilderHero";
import { ExerciseControls, type PrescriptionPatch } from "./ExerciseControls";
import { ExercisePicker, type PickerMode } from "./ExercisePicker";
import { ExerciseTimeline } from "./ExerciseTimeline";
import { RenameSheet } from "./RenameSheet";
import { ResponsiveSheet } from "./ResponsiveSheet";

const SAVE_DELAY_MS = 600;

type Pending = { patch: PrescriptionPatch; timer: ReturnType<typeof setTimeout> };

/**
 * Workout builder (redesign round 5, design C "Session preview"). Shows the workout as you'll do
 * it; tapping an exercise opens its settings (sheet on phone, panel on desktop); Edit switches to
 * reorder/remove. Every change saves on its own. Removing only deletes this workout's row: the
 * library exercise, past sessions, set logs and progress are never touched (see the DELETE route).
 */
export function WorkoutBuilder({ initial }: { initial: BuilderWorkout }) {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const { start, startingId } = useStartWorkout();

  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [weekdays, setWeekdays] = useState(initial.scheduledWeekdays);
  const [exercises, setExercises] = useState<BuilderExercise[]>(initial.exercises);
  const [selectedId, setSelectedId] = useState<string | null>(initial.exercises[0]?.id ?? null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [picker, setPicker] = useState<{ open: boolean; mode: PickerMode; targetId: string | null }>({
    open: false,
    mode: { kind: "add" },
    targetId: null,
  });
  const [renameOpen, setRenameOpen] = useState(false);
  const [swappingId, setSwappingId] = useState<string | null>(null);
  const [busyCount, setBusyCount] = useState(0);
  const [queued, setQueued] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);

  const workoutId = initial.id;
  const exercisesRef = useRef(exercises);
  const pending = useRef(new Map<string, Pending>());

  useEffect(() => {
    exercisesRef.current = exercises;
  }, [exercises]);

  // ---- saving -------------------------------------------------------------------------------

  const track = useCallback(async <T,>(work: Promise<T>): Promise<T> => {
    setBusyCount((n) => n + 1);
    try {
      return await work;
    } finally {
      setBusyCount((n) => n - 1);
    }
  }, []);

  const flushOne = useCallback(
    async (id: string) => {
      const entry = pending.current.get(id);
      if (!entry) return;
      clearTimeout(entry.timer);
      pending.current.delete(id);
      setQueued(pending.current.size);
      const response = await track(
        fetch(`/api/workouts/${workoutId}/exercises/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(entry.patch),
          keepalive: true,
        }).catch(() => null)
      );
      if (response?.ok) {
        setSaveFailed(false);
      } else {
        setSaveFailed(true);
        toast.error("Couldn't save your change. Check your connection and try again.");
      }
    },
    [track, workoutId]
  );

  const flushAll = useCallback(() => Promise.all(Array.from(pending.current.keys()).map(flushOne)), [flushOne]);

  // Leaving the page (or the builder unmounting) sends anything still waiting.
  useEffect(() => {
    const onHide = () => void flushAll();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      void flushAll();
    };
  }, [flushAll]);

  const updateExercise = (id: string, patch: PrescriptionPatch) => {
    setExercises((current) => current.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    const existing = pending.current.get(id);
    if (existing) clearTimeout(existing.timer);
    const merged = { ...(existing?.patch ?? {}), ...patch };
    pending.current.set(id, { patch: merged, timer: setTimeout(() => void flushOne(id), SAVE_DELAY_MS) });
    setQueued(pending.current.size);
    setSaveFailed(false);
  };

  const reload = useCallback(async () => {
    const response = await fetch(`/api/workouts/${workoutId}/builder`, { cache: "no-store" }).catch(() => null);
    if (!response?.ok) return;
    const { workout } = (await response.json()) as { workout: BuilderWorkout };
    setExercises(workout.exercises);
    setSelectedId((current) =>
      current && workout.exercises.some((e) => e.id === current) ? current : (workout.exercises[0]?.id ?? null)
    );
  }, [workoutId]);

  const persistOrder = async (ordered: string[]) => {
    const response = await track(
      fetch(`/api/workouts/${workoutId}/exercises/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: ordered }),
      }).catch(() => null)
    );
    if (!response?.ok) {
      toast.error("Couldn't save the new order");
      await reload();
    }
  };

  // ---- actions ------------------------------------------------------------------------------

  const handleReorder = (activeId: string, overId: string) => {
    const current = exercisesRef.current;
    const next = arrayMove(
      current,
      current.findIndex((e) => e.id === activeId),
      current.findIndex((e) => e.id === overId)
    );
    setExercises(next);
    void persistOrder(next.map((e) => e.id));
  };

  const undoRemove = async (item: BuilderExercise, index: number) => {
    const response = await track(
      fetch(`/api/workouts/${workoutId}/exercises`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exerciseId: item.exerciseId,
          targetSets: item.targetSets,
          targetRepMin: item.targetRepMin,
          targetRepMax: item.targetRepMax,
          targetWeight: item.targetWeight,
          restSeconds: item.restSeconds,
          notes: item.notes,
        }),
      }).catch(() => null)
    );
    if (!response?.ok) {
      toast.error(`Couldn't put ${item.name} back`);
      return;
    }
    const { workoutExercise } = (await response.json()) as { workoutExercise: { id: string } };
    // Put it back where it was, not at the end.
    const ids = exercisesRef.current.map((e) => e.id);
    ids.splice(Math.min(index, ids.length), 0, workoutExercise.id);
    await persistOrder(ids);
    await reload();
  };

  const handleRemove = async (item: BuilderExercise) => {
    const before = exercisesRef.current;
    const index = before.findIndex((e) => e.id === item.id);
    const waiting = pending.current.get(item.id);
    if (waiting) clearTimeout(waiting.timer);
    pending.current.delete(item.id);
    setQueued(pending.current.size);

    const next = before.filter((e) => e.id !== item.id);
    setExercises(next);
    setSheetOpen(false);
    if (selectedId === item.id) setSelectedId(next[Math.min(index, next.length - 1)]?.id ?? null);

    const response = await track(fetch(`/api/workouts/${workoutId}/exercises/${item.id}`, { method: "DELETE" }).catch(() => null));
    if (!response?.ok) {
      setExercises(before);
      toast.error(`Couldn't remove ${item.name}`);
      return;
    }
    toast(`Removed ${item.name}`, {
      description: "Your history for it is kept.",
      action: { label: "Undo", onClick: () => void undoRemove(item, index) },
    });
  };

  const addExercise = async (exercise: ExerciseCardData) => {
    const response = await track(
      fetch(`/api/workouts/${workoutId}/exercises`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exerciseId: exercise.id }),
      }).catch(() => null)
    );
    if (!response?.ok) {
      toast.error(`Couldn't add ${exercise.name}`);
      return false;
    }
    await reload();
    return true;
  };

  const swapExercise = async (targetId: string, exerciseId: string, exerciseName: string) => {
    await flushOne(targetId);
    const response = await track(
      fetch(`/api/workouts/${workoutId}/exercises/${targetId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exerciseId }),
      }).catch(() => null)
    );
    if (!response?.ok) {
      toast.error(`Couldn't swap to ${exerciseName}`);
      return false;
    }
    await reload();
    toast.success(`Swapped to ${exerciseName}`);
    return true;
  };

  const handleSwapSuggestion = async (targetId: string, alt: Alternative) => {
    setSwappingId(alt.id);
    await swapExercise(targetId, alt.id, alt.name);
    setSwappingId(null);
  };

  const handleRename = async (value: { name: string; description: string | null }) => {
    const response = await track(
      fetch(`/api/workouts/${workoutId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value),
      }).catch(() => null)
    );
    if (!response?.ok) {
      toast.error("Couldn't save the name");
      return false;
    }
    setName(value.name);
    setDescription(value.description);
    return true;
  };

  const handleStart = async () => {
    await flushAll();
    await start(workoutId, exercisesRef.current.length);
  };

  const openAdd = () => setPicker({ open: true, mode: { kind: "add" }, targetId: null });
  const openSwapSearch = (item: BuilderExercise) => setPicker({ open: true, mode: { kind: "swap", name: item.name }, targetId: item.id });

  const handleSelect = (id: string) => {
    setSelectedId(id);
    if (!isDesktop) setSheetOpen(true);
  };

  // Edit mode on phone is a focused screen: hide the dock until Done.
  useEffect(() => {
    const root = document.documentElement;
    if (editing && !isDesktop) root.dataset.dockHidden = "true";
    else delete root.dataset.dockHidden;
    return () => {
      delete root.dataset.dockHidden;
    };
  }, [editing, isDesktop]);

  // ---- render -------------------------------------------------------------------------------

  const selected = exercises.find((e) => e.id === selectedId) ?? null;
  const when = repeatLabel(weekdays) ?? initial.dayLabel;
  const eyebrow = when ? `${initial.originLabel} · ${when}` : initial.originLabel;
  const saving = busyCount > 0 || queued > 0;

  const schedule = (
    <ScheduleWeekdaysPicker workoutId={workoutId} initialWeekdays={weekdays} onChange={setWeekdays} showLabel={isDesktop} />
  );

  const selectedControls = selected ? (
    <ExerciseControls
      exercise={selected}
      onChange={(patch) => updateExercise(selected.id, patch)}
      onSwap={(alt) => void handleSwapSuggestion(selected.id, alt)}
      onSearchAll={() => {
        setSheetOpen(false);
        openSwapSearch(selected);
      }}
      onRemove={() => void handleRemove(selected)}
      swappingId={swappingId}
    />
  ) : null;

  const addRow = (
    <button
      type="button"
      onClick={openAdd}
      className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-chart-muted text-[14.5px] font-bold text-primary transition-colors hover:border-primary"
    >
      <Plus className="size-4" aria-hidden />
      Add exercise
    </button>
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-3">
      <div className="flex min-h-[38px] items-center justify-between gap-3">
        <Link href="/workouts" className="flex items-center gap-1 rounded-md text-sm font-bold text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden />
          Workouts
        </Link>
        <div className="flex items-center gap-3.5">
          <p className="hidden items-center gap-1.5 text-[13px] font-bold lg:flex" aria-live="polite">
            {saveFailed ? (
              <span className="flex items-center gap-1.5 text-destructive">
                <AlertCircle className="size-3.5" aria-hidden /> Not saved
              </span>
            ) : saving ? (
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden /> Saving
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-success">
                <Check className="size-3.5" aria-hidden /> Saved
              </span>
            )}
          </p>
          {editing ? (
            <Button size="sm" className="h-[38px] rounded-xl" onClick={() => setEditing(false)}>
              Done
            </Button>
          ) : (
            exercises.length > 0 && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="rounded-md text-sm font-bold text-primary hover:underline hover:underline-offset-4"
              >
                Edit<span className="hidden lg:inline"> list</span>
              </button>
            )
          )}
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[330px_minmax(0,1fr)_360px] lg:items-start lg:gap-[22px]">
        <div className={cn("flex-col gap-3.5", editing && !isDesktop ? "hidden" : "flex")}>
          <BuilderHero
            eyebrow={eyebrow}
            name={name}
            summary={builderSummary(exercises)}
            empty={exercises.length === 0}
            starting={startingId === workoutId}
            onStart={() => void handleStart()}
            onAdd={openAdd}
            onRename={() => setRenameOpen(true)}
            large={isDesktop}
          />
          {isDesktop && schedule}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {editing && !isDesktop && (
            <>
              <div className="grid gap-1">
                <h1 className="font-heading text-2xl font-bold leading-tight tracking-tight">Editing {name}</h1>
                <p className="text-[13px] text-muted-foreground">Drag to reorder. Tap − to remove; you can undo.</p>
              </div>
              {schedule}
            </>
          )}
          {exercises.length === 0 ? (
            <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">No exercises yet. Add some to build this workout.</p>
          ) : (
            <ExerciseTimeline
              exercises={exercises}
              editing={editing}
              selectedId={isDesktop ? selectedId : null}
              onSelect={handleSelect}
              onRemove={(item) => void handleRemove(item)}
              onReorder={handleReorder}
            />
          )}
          {addRow}
        </div>

        {isDesktop && (
          <aside aria-label="Exercise settings" className="sticky top-24 rounded-[22px] border bg-card p-[18px] shadow-card">
            {selectedControls ?? (
              <p className="text-sm text-muted-foreground">Pick an exercise to change its sets, reps and rest.</p>
            )}
          </aside>
        )}
      </div>

      {!isDesktop && selected && (
        <ResponsiveSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          title={selected.name}
          description="Change sets, reps, rest and weight, swap the exercise, or remove it."
          hideTitle
        >
          <div className="pb-3 pt-1">{selectedControls}</div>
        </ResponsiveSheet>
      )}

      <ExercisePicker
        open={picker.open}
        onOpenChange={(open) => setPicker((p) => ({ ...p, open }))}
        mode={picker.mode}
        onPick={(exercise) =>
          picker.targetId ? swapExercise(picker.targetId, exercise.id, exercise.name) : addExercise(exercise)
        }
      />

      <RenameSheet open={renameOpen} onOpenChange={setRenameOpen} name={name} description={description} onSave={handleRename} />
    </div>
  );
}
