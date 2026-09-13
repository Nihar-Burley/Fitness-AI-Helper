"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, SkipForward, Pencil, ArrowLeftRight, CheckCheck, Trophy, Loader2 } from "lucide-react";
import { MuscleMap } from "@/components/muscle-map/MuscleMap";
import { PreviousPerformanceCard, type PreviousPerformanceData } from "./PreviousPerformanceCard";
import { RestTimer } from "./RestTimer";
import { EditPrescriptionSheet, type Prescription } from "./EditPrescriptionSheet";
import { PrCelebration } from "./PrCelebration";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { enqueueOp } from "@/lib/offline/queue";
import { syncManager } from "@/lib/offline/syncManager";
import { track } from "@/lib/analytics/track";
import { SyncStatusBadge } from "@/components/offline/SyncStatusBadge";
import type { MuscleGroup } from "@prisma/client";

export interface ActiveSetLog {
  id: string;
  setNumber: number;
  weight: number;
  reps: number;
  pending?: boolean;
}

export interface ActiveSessionExercise {
  id: string;
  exercise: {
    id: string;
    name: string;
    slug: string;
    primaryMuscle: MuscleGroup;
    secondaryMuscles: MuscleGroup[];
    quickCue: string;
  };
  targetSets: number;
  targetRepMin: number;
  targetRepMax: number;
  targetWeight: number | null;
  restSeconds: number;
  setLogs: ActiveSetLog[];
  previousPerformance: PreviousPerformanceData | null;
}

export function ActiveWorkout({
  sessionId,
  workoutName,
  initialExercises,
}: {
  sessionId: string;
  workoutName: string;
  initialExercises: ActiveSessionExercise[];
}) {
  const router = useRouter();

  const [exercises, setExercises] = useState(initialExercises);
  const [currentIndex, setCurrentIndex] = useState(() => {
    const firstIncomplete = initialExercises.findIndex((e) => e.setLogs.length < e.targetSets);
    return firstIncomplete === -1 ? 0 : firstIncomplete;
  });
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const [editingPrescription, setEditingPrescription] = useState(false);
  const [prToast, setPrToast] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);

  const [timer, setTimer] = useState<{ total: number; remaining: number; paused: boolean } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [gymRoot, setGymRoot] = useState<HTMLDivElement | null>(null);

  const current = exercises[currentIndex];

  useEffect(() => {
    track("workout_started", { sessionId });
    if (!navigator.onLine) track("offline_session_started", { sessionId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const nextSet = current.setLogs.length + 1;
    const lastLogged = current.setLogs[current.setLogs.length - 1];
    const defaultWeight = lastLogged?.weight ?? current.targetWeight ?? current.previousPerformance?.sets[0]?.weight;
    const defaultReps = lastLogged?.reps ?? current.previousPerformance?.sets[0]?.reps ?? current.targetRepMin;
    setWeight(defaultWeight != null ? String(defaultWeight) : "");
    setReps(nextSet <= current.targetSets ? String(defaultReps) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);

  useEffect(() => {
    if (!timer || timer.paused || timer.remaining <= 0) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setTimer((t) => (t ? { ...t, remaining: Math.max(0, t.remaining - 1) } : t));
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
    // Intentionally excludes `timer.remaining` - it changes every tick via the functional
    // setState update below, and including it would tear down/recreate the interval every second.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer?.paused, timer?.total]);

  const allDone = useMemo(() => exercises.every((e) => e.setLogs.length >= e.targetSets), [exercises]);

  const handleCompleteSet = async () => {
    const weightNum = Number(weight) || 0;
    const repsNum = Number(reps) || 0;
    if (repsNum <= 0) return;

    const clientId = crypto.randomUUID();
    const setNumber = current.setLogs.length + 1;
    const optimisticSet: ActiveSetLog = { id: clientId, setNumber, weight: weightNum, reps: repsNum, pending: true };

    setExercises((prev) =>
      prev.map((e) => (e.id === current.id ? { ...e, setLogs: [...e.setLogs, optimisticSet] } : e))
    );
    setTimer({ total: current.restSeconds, remaining: current.restSeconds, paused: false });

    const payload = {
      sessionId,
      sessionExerciseId: current.id,
      setNumber,
      weight: weightNum,
      reps: repsNum,
      clientId,
    };

    try {
      if (!navigator.onLine) throw new Error("offline");
      const response = await fetch(`/api/sessions/${sessionId}/sets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("request-failed");
      const data = await response.json();
      setExercises((prev) =>
        prev.map((e) =>
          e.id === current.id
            ? { ...e, setLogs: e.setLogs.map((s) => (s.id === clientId ? { ...data.set, pending: false } : s)) }
            : e
        )
      );
      track("set_completed", { exerciseId: current.exercise.id });
      if (data.isNewPr) {
        setPrToast(`New PR! ${current.exercise.name}: ${weightNum}kg × ${repsNum}`);
        track("pr_achieved", { exerciseId: current.exercise.id });
      }
    } catch {
      await enqueueOp("log-set", payload, clientId);
    }
  };

  const goToExercise = (index: number) => {
    setCurrentIndex(Math.max(0, Math.min(exercises.length - 1, index)));
  };

  const handleSavePrescription = async (value: Prescription) => {
    setExercises((prev) => prev.map((e) => (e.id === current.id ? { ...e, ...value } : e)));
    setEditingPrescription(false);
    await fetch(`/api/sessions/${sessionId}/exercises/${current.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value),
    });
  };

  const handleCompleteWorkout = async () => {
    setCompleting(true);
    let completedLive = false;
    try {
      if (!navigator.onLine) throw new Error("offline");
      const response = await fetch(`/api/sessions/${sessionId}/complete`, { method: "POST" });
      if (!response.ok) throw new Error("request-failed");
      completedLive = true;
    } catch {
      await enqueueOp("complete-session", { sessionId }, `complete-${sessionId}`);
    }
    track("workout_completed", { sessionId });
    // If completion is only queued (offline), the session record isn't COMPLETED yet -
    // send the user to the list rather than a detail page that would show stale status.
    router.push(completedLive ? `/history/${sessionId}` : "/history");
  };

  useEffect(() => {
    if (!syncManager) return;
    return syncManager.onOpSynced((opId) => {
      setExercises((prev) =>
        prev.map((e) => ({
          ...e,
          setLogs: e.setLogs.map((s) => (s.id === opId ? { ...s, pending: false } : s)),
        }))
      );
    });
  }, []);

  useEffect(() => {
    return () => {
      syncManager?.retryNow();
    };
  }, []);

  return (
    // Scoped "gym" class (not the global theme toggle) - Gym Mode always applies here regardless
    // of the user's site-wide light/dark/gym preference, and never leaks to other pages since it's
    // not global state (a hard navigation away can't leave it "stuck" on).
    <div ref={setGymRoot} className="gym min-h-dvh bg-background text-foreground">
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 pb-8 pt-4">
      <div className="mb-2 flex justify-end">
        <SyncStatusBadge />
      </div>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">{workoutName}</p>
          <p className="text-xs text-muted-foreground">
            Exercise {currentIndex + 1} of {exercises.length}
          </p>
        </div>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setEditingPrescription(true)}
          aria-label="Edit this exercise's targets"
          className="rounded-full"
        >
          <Pencil className="size-4" aria-hidden />
        </Button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1 className="text-2xl font-bold uppercase tracking-tight text-foreground">{current.exercise.name}</h1>

          <div className="mt-3 flex justify-center">
            <MuscleMap
              primaryMuscle={current.exercise.primaryMuscle}
              secondaryMuscles={current.exercise.secondaryMuscles}
              compact
            />
          </div>

          <p className="mt-3 rounded-lg bg-card p-3 text-center text-sm font-medium text-primary">
            {current.exercise.quickCue}
          </p>

          <div className="mt-4">
            <PreviousPerformanceCard data={current.previousPerformance} />
          </div>

          <div className="mt-4">
            <p className="mb-2 text-sm font-semibold text-foreground/90">
              Target: {current.targetSets} &times; {current.targetRepMin}
              {current.targetRepMax !== current.targetRepMin ? `-${current.targetRepMax}` : ""}
              {current.targetWeight ? ` @ ${current.targetWeight}kg` : ""}
            </p>
            <ul className="flex flex-col gap-1">
              {current.setLogs.map((set) => (
                <li
                  key={set.id}
                  className="flex items-center justify-between rounded-lg bg-card px-3 py-2 text-foreground"
                >
                  <span>
                    Set {set.setNumber}: {set.weight} kg &times; {set.reps}
                  </span>
                  <span>
                    {set.pending ? (
                      <span className="text-xs text-primary">Pending sync</span>
                    ) : (
                      <CheckCheck className="size-4 text-success" aria-hidden />
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {current.setLogs.length < current.targetSets ? (
            <div className="mt-4 rounded-xl bg-card p-4">
              <p className="mb-2 text-sm font-semibold text-foreground/90">Set {current.setLogs.length + 1}</p>
              <div className="flex gap-3">
                <div className="flex-1">
                  <Label htmlFor="active-weight" className="mb-1 text-xs text-muted-foreground">
                    Weight (kg)
                  </Label>
                  <Input
                    id="active-weight"
                    type="number"
                    inputMode="decimal"
                    step={0.5}
                    min={0}
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className="h-12 text-lg"
                  />
                </div>
                <div className="flex-1">
                  <Label htmlFor="active-reps" className="mb-1 text-xs text-muted-foreground">
                    Reps
                  </Label>
                  <Input
                    id="active-reps"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={reps}
                    onChange={(e) => setReps(e.target.value)}
                    className="h-12 text-lg"
                  />
                </div>
              </div>
              <Button size="lg" className="mt-3 w-full" onClick={handleCompleteSet}>
                Complete Set
              </Button>
            </div>
          ) : (
            <div className="mt-4 rounded-xl bg-success/10 p-3 text-center text-sm font-medium text-success">
              All sets complete for this exercise
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {timer && timer.remaining >= 0 && (
        <div className="mt-4">
          <RestTimer
            remaining={timer.remaining}
            total={timer.total}
            paused={timer.paused}
            onTogglePause={() => setTimer((t) => (t ? { ...t, paused: !t.paused } : t))}
            onAdd30={() => setTimer((t) => (t ? { ...t, total: t.total + 30, remaining: t.remaining + 30 } : t))}
            onSkip={() => setTimer((t) => (t ? { ...t, remaining: 0 } : t))}
          />
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <Button asChild variant="outline" className="flex-1">
          <Link href={`/exercises/${current.exercise.slug}`}>
            <ArrowLeftRight />
            Substitute
          </Link>
        </Button>
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => goToExercise(currentIndex + 1)}
          disabled={currentIndex === exercises.length - 1}
        >
          <SkipForward />
          Skip
        </Button>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <Button
          variant="ghost"
          className="text-muted-foreground"
          onClick={() => goToExercise(currentIndex - 1)}
          disabled={currentIndex === 0}
        >
          <ChevronLeft />
          Previous
        </Button>
        {currentIndex < exercises.length - 1 ? (
          <Button variant="secondary" onClick={() => goToExercise(currentIndex + 1)}>
            Next Exercise
            <ChevronRight />
          </Button>
        ) : (
          <Button onClick={handleCompleteWorkout} disabled={completing}>
            {completing ? <Loader2 className="animate-spin" /> : <Trophy />}
            {completing ? "Finishing..." : "Finish Workout"}
          </Button>
        )}
      </div>

      {allDone && currentIndex < exercises.length - 1 && (
        <button
          onClick={handleCompleteWorkout}
          disabled={completing}
          className="mt-3 text-center text-sm font-medium text-primary underline-offset-2 hover:underline"
        >
          All exercises complete - finish workout now
        </button>
      )}

      {prToast && <PrCelebration message={prToast} onDone={() => setPrToast(null)} />}

      {editingPrescription && (
        <EditPrescriptionSheet
          exerciseName={current.exercise.name}
          initial={{
            targetSets: current.targetSets,
            targetRepMin: current.targetRepMin,
            targetRepMax: current.targetRepMax,
            targetWeight: current.targetWeight,
            restSeconds: current.restSeconds,
            notes: null,
          }}
          onClose={() => setEditingPrescription(false)}
          onSave={handleSavePrescription}
          container={gymRoot}
        />
      )}
    </div>
    </div>
  );
}
