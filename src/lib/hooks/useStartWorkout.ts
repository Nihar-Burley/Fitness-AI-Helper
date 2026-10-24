"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

/**
 * Starts a session from a workout template and opens the active-workout screen. An empty workout
 * can't be started, so it opens the builder instead. Shared by every "Start workout" button.
 */
export function useStartWorkout() {
  const router = useRouter();
  const [startingId, setStartingId] = useState<string | null>(null);

  const start = useCallback(
    async (workoutId: string, exerciseCount: number) => {
      if (exerciseCount === 0) {
        router.push(`/workouts/${workoutId}`);
        return;
      }
      setStartingId(workoutId);
      try {
        const response = await fetch(`/api/workouts/${workoutId}/start`, { method: "POST" });
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          toast.error(data.error ?? "Could not start workout");
          setStartingId(null);
          return;
        }
        const { session } = await response.json();
        router.push(`/workout/session/${session.id}`);
      } catch {
        toast.error("Could not start workout. Check your connection and try again.");
        setStartingId(null);
      }
    },
    [router]
  );

  return { start, startingId };
}
