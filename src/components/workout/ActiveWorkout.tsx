"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, SkipForward, Pencil, ArrowLeftRight, CheckCheck, Trophy, Loader2, Plus, Minus } from "lucide-react";
import { toast } from "sonner";
import { MuscleMap } from "@/components/muscle-map/MuscleMap";
import { PreviousPerformanceCard, type PreviousPerformanceData } from "./PreviousPerformanceCard";
import { RestTimer } from "./RestTimer";
import { EditPrescriptionSheet, type Prescription } from "./EditPrescriptionSheet";
import { PrCelebration } from "./PrCelebration";
import { Button } from "@/components/ui/button";
import { NumberStepper } from "./NumberStepper";
import { HoldTimer } from "./HoldTimer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { enqueueOp } from "@/lib/offline/queue";
import { syncManager } from "@/lib/offline/syncManager";
import { track } from "@/lib/analytics/track";
import { SyncStatusBadge } from "@/components/offline/SyncStatusBadge";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/providers/ThemeProvider";
import {
  TRACKING_FIELDS,
  formatSet,
  inputsFromMeasurement,
  formatTarget,
  measurementFromInputs,
  type SetMeasurement,
} from "@/lib/exercises/trackingType";
import type { MuscleGroup, TrackingType } from "@prisma/client";

/** Distinguishes a real server-side rejection (bad payload, auth, 5xx) from an actual
 * connectivity failure - only the latter should go into the offline retry queue silently. */
class ServerRejectedError extends Error {}

export interface ActiveSetLog extends SetMeasurement {
  id: string;
  setNumber: number;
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
    trackingType: TrackingType;
  };
  targetSets: number;
  targetRepMin: number;
  targetRepMax: number;
  targetWeight: number | null;
  restSeconds: number;
  setLogs: ActiveSetLog[];
  previousPerformance: PreviousPerformanceData | null;
}

export interface UnseenPr extends SetMeasurement {
  id: string;
  exerciseName: string;
  trackingType: TrackingType;
}

interface PrQueueItem {
  id: string;
  message: string;
}

function formatPrMessage(exerciseName: string, set: SetMeasurement, trackingType: TrackingType) {
  return `New PR! ${exerciseName}: ${formatSet(set, trackingType)}`;
}

export function ActiveWorkout({
  sessionId,
  workoutName,
  initialExercises,
  initialPrQueue = [],
}: {
  sessionId: string;
  workoutName: string;
  initialExercises: ActiveSessionExercise[];
  initialPrQueue?: UnseenPr[];
}) {
  const router = useRouter();
  const { gymMode } = useTheme();

  const [exercises, setExercises] = useState(initialExercises);
  const [currentIndex, setCurrentIndex] = useState(() => {
    const firstIncomplete = initialExercises.findIndex((e) => e.setLogs.length < e.targetSets);
    return firstIncomplete === -1 ? 0 : firstIncomplete;
  });
  // "load" is kg (weight, added weight, or assistance) and "amount" is reps, seconds, or meters,
  // depending on the exercise's tracking type - see TRACKING_FIELDS.
  const [load, setLoad] = useState("");
  const [amount, setAmount] = useState("");
  // Bodyweight reps and holds only ask for reps/time; added weight sits behind a toggle.
  const [showLoad, setShowLoad] = useState(true);
  const [inputError, setInputError] = useState<string | null>(null);
  const [editingPrescription, setEditingPrescription] = useState(false);
  // Queued, not a single slot - multiple PRs achieved in quick succession (e.g. two exercises
  // in a row) play one at a time instead of the later one clobbering the earlier one's animation
  // and its "seen" write. Seeded from PRs the server knows are unseen for this session, so a
  // refresh that interrupts the celebration before it finishes still gets to show it once more -
  // only a PR that actually finished its animation (and got marked seen below) is gone for good.
  const [prQueue, setPrQueue] = useState<PrQueueItem[]>(() =>
    initialPrQueue.map((pr) => ({ id: pr.id, message: formatPrMessage(pr.exerciseName, pr, pr.trackingType) }))
  );
  // Stable across renders (unlike an inline arrow) - the rest timer re-renders this component
  // every second, and PrCelebration's animation effect used to depend on this identity, so it
  // was getting torn down and restarted every tick and could never reach its own onComplete.
  const handlePrDone = useCallback(() => {
    setPrQueue((prev) => {
      const [dismissed, ...rest] = prev;
      if (dismissed) {
        fetch(`/api/personal-records/${dismissed.id}/seen`, { method: "PATCH" }).catch(() => {});
      }
      return rest;
    });
  }, []);
  const [completing, setCompleting] = useState(false);
  const [confirmEarlyFinish, setConfirmEarlyFinish] = useState(false);

  const [timer, setTimer] = useState<{ total: number; remaining: number; paused: boolean } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [gymRoot, setGymRoot] = useState<HTMLDivElement | null>(null);

  const current = exercises[currentIndex];
  const trackingType = current.exercise.trackingType;
  const fields = TRACKING_FIELDS[trackingType];

  useEffect(() => {
    track("workout_started", { sessionId });
    if (!navigator.onLine) track("offline_session_started", { sessionId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const nextSet = current.setLogs.length + 1;
    const lastLogged = current.setLogs[current.setLogs.length - 1];
    const previousFirst = current.previousPerformance?.sets[0];
    // Defaults are in the inputs' units (e.g. km and minutes for cardio), not the stored ones.
    const lastInputs = lastLogged ? inputsFromMeasurement(trackingType, lastLogged) : null;
    const previousInputs = previousFirst ? inputsFromMeasurement(trackingType, previousFirst) : null;
    const targetLoad = fields.loadField === "weight" ? current.targetWeight : null;
    const defaultLoad = lastInputs?.load ?? targetLoad ?? previousInputs?.load;
    const defaultAmount = lastInputs?.amount || previousInputs?.amount || current.targetRepMin;
    setLoad(defaultLoad ? String(defaultLoad) : "");
    setShowLoad(!fields.loadHiddenByDefault || Boolean(defaultLoad && defaultLoad > 0));
    setAmount(nextSet <= current.targetSets ? String(defaultAmount) : "");
    setInputError(null);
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

  useEffect(() => {
    if (!timer || timer.remaining > 0) return;
    // Rest hit zero (by countdown or Skip) - a one-handed, standing-at-the-rack screen needs more
    // than a visual "0:00" cue, and the card shouldn't linger forever once rest is over.
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate([120, 80, 120]);
    const dismiss = setTimeout(() => setTimer((t) => (t && t.remaining <= 0 ? null : t)), 4000);
    return () => clearTimeout(dismiss);
    // Deliberately keyed on `timer?.remaining` alone (not the whole `timer` object) - this should
    // fire exactly once when remaining reaches zero, not on every `paused`/`total` change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer?.remaining]);

  const allDone = useMemo(() => exercises.every((e) => e.setLogs.length >= e.targetSets), [exercises]);

  const handleCompleteSet = async () => {
    const loadNum = showLoad ? Number(load) || 0 : 0;
    const amountNum = Number(amount) || 0;
    if (amountNum <= 0) {
      setInputError(`Enter ${fields.amountNoun} to complete this set`);
      return;
    }
    if (!fields.loadOptional && loadNum <= 0) {
      setInputError("Enter the weight to complete this set");
      return;
    }
    setInputError(null);

    const clientId = crypto.randomUUID();
    const setNumber = current.setLogs.length + 1;
    const measurement = measurementFromInputs(trackingType, loadNum, amountNum);
    const optimisticSet: ActiveSetLog = { id: clientId, setNumber, ...measurement, pending: true };

    setExercises((prev) =>
      prev.map((e) => (e.id === current.id ? { ...e, setLogs: [...e.setLogs, optimisticSet] } : e))
    );
    // Stretch flows and cardio are often prescribed with no rest - don't flash an empty timer.
    if (current.restSeconds > 0) {
      setTimer({ total: current.restSeconds, remaining: current.restSeconds, paused: false });
    }

    const payload = {
      sessionId,
      sessionExerciseId: current.id,
      setNumber,
      ...measurement,
      clientId,
    };

    try {
      if (!navigator.onLine) throw new Error("offline");
      const response = await fetch(`/api/sessions/${sessionId}/sets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new ServerRejectedError(data.error ?? "Could not save this set");
      }
      const data = await response.json();
      setExercises((prev) =>
        prev.map((e) =>
          e.id === current.id
            ? { ...e, setLogs: e.setLogs.map((s) => (s.id === clientId ? { ...data.set, pending: false } : s)) }
            : e
        )
      );
      track("set_completed", { exerciseId: current.exercise.id });
      if (data.isNewPr && data.personalRecordId) {
        const message = formatPrMessage(current.exercise.name, measurement, trackingType);
        setPrQueue((prev) => [...prev, { id: data.personalRecordId as string, message }]);
        track("pr_achieved", { exerciseId: current.exercise.id });
      }
    } catch (error) {
      if (error instanceof ServerRejectedError) {
        // A real rejection (bad payload, auth, 5xx) - retrying it unchanged would just fail the
        // same way every sync cycle, so surface it now and roll back the optimistic set instead
        // of silently queuing it forever.
        setExercises((prev) =>
          prev.map((e) => (e.id === current.id ? { ...e, setLogs: e.setLogs.filter((s) => s.id !== clientId) } : e))
        );
        toast.error(error.message);
        return;
      }
      await enqueueOp("log-set", payload, clientId);
    }
  };

  const goToExercise = (index: number) => {
    setCurrentIndex(Math.max(0, Math.min(exercises.length - 1, index)));
  };

  const handleSavePrescription = async (value: Prescription) => {
    setExercises((prev) => prev.map((e) => (e.id === current.id ? { ...e, ...value } : e)));
    setEditingPrescription(false);
    try {
      const response = await fetch(`/api/sessions/${sessionId}/exercises/${current.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value),
      });
      if (!response.ok) throw new Error("request-failed");
    } catch {
      toast.error("Could not save the updated targets - try again");
    }
  };

  const handleCompleteWorkout = async () => {
    setConfirmEarlyFinish(false);
    setCompleting(true);
    let completedLive = false;
    try {
      if (!navigator.onLine) throw new Error("offline");
      const response = await fetch(`/api/sessions/${sessionId}/complete`, { method: "POST" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new ServerRejectedError(data.error ?? "Could not finish this workout");
      }
      completedLive = true;
    } catch (error) {
      if (error instanceof ServerRejectedError) {
        setCompleting(false);
        toast.error(error.message);
        return;
      }
      await enqueueOp("complete-session", { sessionId }, `complete-${sessionId}`);
    }
    track("workout_completed", { sessionId });
    // If completion is only queued (offline), the session record isn't COMPLETED yet -
    // send the user to the list rather than a detail page that would show stale status.
    router.push(completedLive ? `/history/${sessionId}` : "/history");
  };

  const handleFinishTapped = () => {
    if (!allDone) {
      setConfirmEarlyFinish(true);
      return;
    }
    void handleCompleteWorkout();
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
    // Gym Mode is an optional setting (Profile) scoped to this screen only: extra-dark and bigger
    // controls. Without it the workout follows the normal light/dark theme. The wrapper is also the
    // portal container for dialogs/sheets, so they pick up the same theme.
    <div ref={setGymRoot} className={cn("min-h-dvh bg-background text-foreground", gymMode && "gym")}>
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 pb-8 pt-4">
      <div className="mb-2 flex justify-end">
        <SyncStatusBadge />
      </div>
      <div className="mb-3">
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">{workoutName}</p>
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
        <div className="mt-2 flex items-center gap-2">
          <div className="flex flex-1 gap-1" aria-hidden>
            {exercises.map((e, i) => (
              <span
                key={e.id}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-colors",
                  e.setLogs.length >= e.targetSets
                    ? "bg-success"
                    : i === currentIndex
                      ? "bg-primary"
                      : "bg-muted"
                )}
              />
            ))}
          </div>
          <p className="shrink-0 text-xs font-medium text-muted-foreground">
            Exercise {currentIndex + 1} of {exercises.length}
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1 className="text-[28px] font-bold leading-tight text-foreground">{current.exercise.name}</h1>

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
            <PreviousPerformanceCard data={current.previousPerformance} trackingType={trackingType} />
          </div>

          <div className="mt-4">
            <p className="mb-2 text-sm font-semibold text-foreground/90">
              Target: {formatTarget(current, trackingType)}
            </p>
            <ul className="flex flex-col gap-1">
              {current.setLogs.map((set) => (
                <li
                  key={set.id}
                  className="flex items-center justify-between rounded-lg bg-card px-3 py-2 text-foreground"
                >
                  <span>
                    Set {set.setNumber}: {formatSet(set, trackingType)}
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
              {fields.hasTimer && (
                <HoldTimer
                  key={`${current.id}-${current.setLogs.length}`}
                  label={fields.amountUnit === "min" ? "session" : "hold"}
                  targetSeconds={current.targetRepMin * fields.amountScale}
                  onStop={(seconds) => {
                    const inUnits = seconds / fields.amountScale;
                    setAmount(String(Math.round(inUnits * 10 ** fields.amountDecimals) / 10 ** fields.amountDecimals));
                    setInputError(null);
                  }}
                />
              )}
              <div className={cn("flex gap-3", fields.hasTimer && "mt-3")}>
                {showLoad && (
                  <NumberStepper
                    id="active-weight"
                    label={fields.loadLabel}
                    value={load}
                    onChange={(value) => {
                      setLoad(value);
                      setInputError(null);
                    }}
                    step={fields.loadStep}
                    decimals={2}
                    className="flex-1"
                  />
                )}
                <NumberStepper
                  id="active-reps"
                  label={fields.amountLabel}
                  value={amount}
                  onChange={(value) => {
                    setAmount(value);
                    setInputError(null);
                  }}
                  step={fields.amountStep}
                  decimals={fields.amountDecimals}
                  className="flex-1"
                />
              </div>
              {fields.loadHiddenByDefault && (
                <button
                  type="button"
                  onClick={() => {
                    if (showLoad) setLoad("");
                    setShowLoad(!showLoad);
                    setInputError(null);
                  }}
                  className="mt-2 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-primary underline-offset-2 hover:underline"
                >
                  {showLoad ? <Minus className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
                  {showLoad ? "Remove added weight" : "Add weight (vest, belt, plate)"}
                </button>
              )}
              {inputError && (
                <p role="alert" className="mt-2 text-sm font-medium text-destructive">
                  {inputError}
                </p>
              )}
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
          <Link href={`/exercises/${current.exercise.slug}?tab=alternatives`}>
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
          <Button onClick={handleFinishTapped} disabled={completing}>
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

      {prQueue[0] && <PrCelebration key={prQueue[0].id} message={prQueue[0].message} onDone={handlePrDone} />}

      <AlertDialog open={confirmEarlyFinish} onOpenChange={setConfirmEarlyFinish}>
        <AlertDialogContent container={gymRoot}>
          <AlertDialogHeader>
            <AlertDialogTitle>Finish with sets remaining?</AlertDialogTitle>
            <AlertDialogDescription>
              Not every exercise has all its sets logged yet. You can go back and finish them, or
              end the workout now with what you&apos;ve logged so far.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            <AlertDialogAction onClick={handleCompleteWorkout} disabled={completing}>
              Finish anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {editingPrescription && (
        <EditPrescriptionSheet
          exerciseName={current.exercise.name}
          trackingType={trackingType}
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
