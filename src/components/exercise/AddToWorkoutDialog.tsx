"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Plus, Check } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

interface WorkoutSummary {
  id: string;
  name: string;
  exercises: { id: string }[];
}

export function AddToWorkoutDialog({
  exerciseId,
  exerciseName,
  variant = "button",
  className,
}: {
  exerciseId: string;
  exerciseName: string;
  /** "button": full "Add to workout" button. "icon": compact square + button for tight headers. */
  variant?: "button" | "icon";
  className?: string;
}) {
  const { status } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [workouts, setWorkouts] = useState<WorkoutSummary[] | null>(null);
  const [addedTo, setAddedTo] = useState<string | null>(null);
  const [newWorkoutName, setNewWorkoutName] = useState("");

  useEffect(() => {
    if (!open || workouts !== null) return;
    setLoading(true);
    fetch("/api/workouts")
      .then((r) => r.json())
      .then((data) => setWorkouts(data.workouts ?? []))
      .catch(() => toast.error("Could not load your workouts"))
      .finally(() => setLoading(false));
  }, [open, workouts]);

  const handleOpen = () => {
    if (status !== "authenticated") {
      router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setOpen(true);
  };

  const addTo = async (workoutId: string, workoutName: string) => {
    const response = await fetch(`/api/workouts/${workoutId}/exercises`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseId }),
    });
    if (!response.ok) {
      toast.error("Could not add this exercise. Please try again.");
      return;
    }
    setAddedTo(workoutId);
    toast.success(`Added to ${workoutName}`, {
      action: { label: "View workout", onClick: () => router.push(`/workouts/${workoutId}`) },
    });
  };

  const createAndAdd = async () => {
    if (!newWorkoutName.trim()) return;
    const name = newWorkoutName.trim();
    const createResponse = await fetch("/api/workouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!createResponse.ok) {
      toast.error("Could not create workout. Please try again.");
      return;
    }
    const { workout } = await createResponse.json();
    setNewWorkoutName("");
    setWorkouts((prev) => [{ id: workout.id, name, exercises: [] }, ...(prev ?? [])]);
    await addTo(workout.id, name);
  };

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={handleOpen}
          aria-label="Add to workout"
          className={cn("flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-primary text-primary-foreground", className)}
        >
          <Plus className="size-5" aria-hidden />
        </button>
      ) : (
        <Button className={cn("h-[50px] px-5", className)} onClick={handleOpen}>
          <Plus aria-hidden />
          Add to workout
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Add &ldquo;{exerciseName}&rdquo; to a workout</DialogTitle>
          </DialogHeader>

          {loading && <Spinner label="Loading your workouts" />}

          {!loading && workouts && workouts.length > 0 && (
            <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
              {workouts.map((w) => (
                <li key={w.id}>
                  <button
                    onClick={() => addTo(w.id, w.name)}
                    disabled={addedTo === w.id}
                    className="flex w-full items-center justify-between rounded-lg border border-border px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-60"
                  >
                    <span>
                      <span className="font-medium text-foreground">{w.name}</span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {w.exercises.length} exercise{w.exercises.length === 1 ? "" : "s"}
                      </span>
                    </span>
                    {addedTo === w.id ? (
                      <span className="flex items-center gap-1 text-xs font-medium text-success">
                        <Check className="size-3.5" /> Added
                      </span>
                    ) : (
                      <Plus className="size-4 text-muted-foreground" aria-hidden />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {!loading && workouts && workouts.length === 0 && (
            <p className="text-sm text-muted-foreground">
              You don&apos;t have any workouts yet. Create one below to add this exercise.
            </p>
          )}

          <Separator />

          <div className="flex gap-2">
            <Input
              type="text"
              placeholder="New workout name"
              value={newWorkoutName}
              onChange={(e) => setNewWorkoutName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createAndAdd()}
            />
            <Button variant="outline" onClick={createAndAdd} disabled={!newWorkoutName.trim()}>
              Create
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
