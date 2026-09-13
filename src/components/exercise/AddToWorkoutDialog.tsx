"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";

interface WorkoutSummary {
  id: string;
  name: string;
  exercises: { id: string }[];
}

export function AddToWorkoutDialog({ exerciseId, exerciseName }: { exerciseId: string; exerciseName: string }) {
  const { status } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [workouts, setWorkouts] = useState<WorkoutSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [addedTo, setAddedTo] = useState<string | null>(null);
  const [newWorkoutName, setNewWorkoutName] = useState("");

  useEffect(() => {
    if (!open || workouts !== null) return;
    setLoading(true);
    fetch("/api/workouts")
      .then((r) => r.json())
      .then((data) => setWorkouts(data.workouts ?? []))
      .catch(() => setError("Could not load your workouts"))
      .finally(() => setLoading(false));
  }, [open, workouts]);

  const handleOpen = () => {
    if (status !== "authenticated") {
      router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setOpen(true);
  };

  const addTo = async (workoutId: string) => {
    setError(null);
    const response = await fetch(`/api/workouts/${workoutId}/exercises`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseId }),
    });
    if (!response.ok) {
      setError("Could not add this exercise. Please try again.");
      return;
    }
    setAddedTo(workoutId);
  };

  const createAndAdd = async () => {
    if (!newWorkoutName.trim()) return;
    setError(null);
    const createResponse = await fetch("/api/workouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newWorkoutName.trim() }),
    });
    if (!createResponse.ok) {
      setError("Could not create workout. Please try again.");
      return;
    }
    const { workout } = await createResponse.json();
    await addTo(workout.id);
  };

  if (!open) {
    return (
      <Button size="lg" className="w-full" onClick={handleOpen}>
        <Plus className="size-5" aria-hidden />
        Add to Workout
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Add ${exerciseName} to a workout`}>
      <button aria-label="Close" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
      <div className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-2xl bg-white p-4 pb-[calc(env(safe-area-inset-bottom)+16px)] dark:bg-slate-900 sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Add to Workout</h2>
          <button onClick={() => setOpen(false)} aria-label="Close" className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {loading && <Spinner label="Loading your workouts" />}
        {error && <p className="mb-3 text-sm text-red-600 dark:text-red-400">{error}</p>}

        {!loading && workouts && workouts.length > 0 && (
          <ul className="mb-4 flex flex-col gap-2">
            {workouts.map((w) => (
              <li key={w.id}>
                <button
                  onClick={() => addTo(w.id)}
                  disabled={addedTo === w.id}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-left text-sm hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <span>
                    <span className="font-medium text-slate-900 dark:text-white">{w.name}</span>
                    <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                      {w.exercises.length} exercise{w.exercises.length === 1 ? "" : "s"}
                    </span>
                  </span>
                  {addedTo === w.id ? (
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Added ✓</span>
                  ) : (
                    <Plus className="size-4 text-slate-400" aria-hidden />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}

        {!loading && workouts && workouts.length === 0 && (
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            You don&apos;t have any workouts yet. Create one below to add this exercise.
          </p>
        )}

        <div className="flex gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
          <input
            type="text"
            placeholder="New workout name"
            value={newWorkoutName}
            onChange={(e) => setNewWorkoutName(e.target.value)}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <Button variant="outline" onClick={createAndAdd} disabled={!newWorkoutName.trim()}>
            Create
          </Button>
        </div>
      </div>
    </div>
  );
}
