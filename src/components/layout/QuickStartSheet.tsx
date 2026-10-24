"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ChevronRight, ClipboardList, Loader2, Play, Plus, RotateCcw } from "lucide-react";

import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useStartWorkout } from "@/lib/hooks/useStartWorkout";

interface QuickStartData {
  activeSession: { id: string; workoutName: string; setCount: number } | null;
  workouts: { id: string; name: string; exerciseCount: number; minutes: number; scheduledToday: boolean }[];
}

type LoadState = { kind: "loading" } | { kind: "error" } | { kind: "ready"; data: QuickStartData };

/** `trigger` must be a single button element; tapping it opens the sheet and loads fresh data. */
export function QuickStartSheet({ trigger }: { trigger: React.ReactElement }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const { start, startingId } = useStartWorkout();

  const fetchData = useCallback(async () => {
    try {
      const response = await fetch("/api/quick-start", { cache: "no-store" });
      if (!response.ok) throw new Error(String(response.status));
      setState({ kind: "ready", data: (await response.json()) as QuickStartData });
    } catch {
      setState({ kind: "error" });
    }
  }, []);

  const retry = () => {
    setState({ kind: "loading" });
    void fetchData();
  };

  const handleOpenChange = (next: boolean) => {
    // Always show a fresh list: reset to the skeleton and reload on every open.
    setState({ kind: "loading" });
    if (next) void fetchData();
    setOpen(next);
  };

  const close = () => handleOpenChange(false);

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Start a workout</DrawerTitle>
          <DrawerDescription>Pick one of your workouts. Today&rsquo;s plan is at the top.</DrawerDescription>
        </DrawerHeader>

        <div className="flex min-h-0 flex-col gap-2 overflow-y-auto px-4 pb-2">
          {state.kind === "loading" && (
            <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading your workouts">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-[68px] rounded-2xl" />
              ))}
            </div>
          )}

          {state.kind === "error" && (
            <div className="flex flex-col items-start gap-3 rounded-2xl bg-muted p-4">
              <p className="text-sm">Couldn&rsquo;t load your workouts. If you&rsquo;re offline, open Workouts to use the saved copy.</p>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={retry}>
                  <RotateCcw /> Try again
                </Button>
                <Button size="sm" variant="ghost" asChild>
                  <Link href="/workouts" onClick={close}>Open Workouts</Link>
                </Button>
              </div>
            </div>
          )}

          {state.kind === "ready" && (
            <>
              {state.data.activeSession && (
                <Link
                  href={`/workout/session/${state.data.activeSession.id}`}
                  onClick={close}
                  className="flex items-center gap-3 rounded-2xl bg-primary p-4 text-primary-foreground"
                >
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary-foreground/15">
                    <Play className="size-5 fill-current" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm opacity-85">Unfinished workout</span>
                    <span className="block truncate font-heading text-lg font-semibold">Resume {state.data.activeSession.workoutName}</span>
                  </span>
                  <span className="text-sm tabular-nums opacity-85">
                    {state.data.activeSession.setCount} {state.data.activeSession.setCount === 1 ? "set" : "sets"} done
                  </span>
                </Link>
              )}

              {state.data.workouts.length === 0 ? (
                <div className="flex flex-col items-start gap-3 rounded-2xl bg-muted p-4">
                  <p className="text-sm">You don&rsquo;t have any workouts yet. Start from a ready-made plan or build your own.</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" asChild>
                      <Link href="/workouts/templates" onClick={close}>Browse plans</Link>
                    </Button>
                    <Button size="sm" variant="secondary" asChild>
                      <Link href="/workouts/new" onClick={close}>
                        <Plus /> Build a workout
                      </Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <ul className="flex flex-col gap-2">
                  {state.data.workouts.map((workout) => {
                    const starting = startingId === workout.id;
                    return (
                      <li key={workout.id} className="flex items-center gap-3 rounded-2xl border bg-card p-3 pl-4">
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-2 font-semibold">
                            <span className="truncate">{workout.name}</span>
                            {workout.scheduledToday && (
                              <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary">Today</span>
                            )}
                          </p>
                          <p className="text-sm tabular-nums text-muted-foreground">
                            {workout.exerciseCount === 0
                              ? "No exercises yet"
                              : `${workout.exerciseCount} ${workout.exerciseCount === 1 ? "exercise" : "exercises"} · about ${workout.minutes} min`}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant={workout.exerciseCount === 0 ? "secondary" : "default"}
                          disabled={startingId !== null}
                          onClick={() => void start(workout.id, workout.exerciseCount)}
                          aria-label={workout.exerciseCount === 0 ? `Add exercises to ${workout.name}` : `Start ${workout.name}`}
                        >
                          {starting ? <Loader2 className="animate-spin" /> : workout.exerciseCount === 0 ? <Plus /> : <Play className="fill-current" />}
                          {workout.exerciseCount === 0 ? "Add" : "Start"}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>

        <Link
          href="/workouts"
          onClick={close}
          className="mx-4 mt-2 flex items-center gap-3 rounded-2xl px-2 py-3 font-semibold hover:bg-accent"
        >
          <ClipboardList className="size-5 text-muted-foreground" aria-hidden />
          <span className="flex-1">All workouts and plans</span>
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
        </Link>
      </DrawerContent>
    </Drawer>
  );
}
