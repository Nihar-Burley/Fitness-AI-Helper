"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Plus, Play, Loader2, Dumbbell, Check } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Magnetic } from "@/components/ui/magnetic";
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
import { WorkoutExerciseRow, type WorkoutExerciseRowData } from "./WorkoutExerciseRow";
import { EditPrescriptionSheet, type Prescription } from "./EditPrescriptionSheet";
import { ExercisePickerDialog } from "./ExercisePickerDialog";
import { ScheduleWeekdaysPicker } from "./ScheduleWeekdaysPicker";
import { WorkoutOriginBadge, type WorkoutOrigin } from "./WorkoutOriginBadge";

interface WorkoutBuilderProps {
  workoutId: string;
  initialName: string;
  initialDescription: string | null;
  initialExercises: WorkoutExerciseRowData[];
  initialScheduledWeekdays: number[];
  origin: WorkoutOrigin;
}

export function WorkoutBuilder({
  workoutId,
  initialName,
  initialDescription,
  initialExercises,
  initialScheduledWeekdays,
  origin,
}: WorkoutBuilderProps) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription ?? "");
  const [exercises, setExercises] = useState<WorkoutExerciseRowData[]>(initialExercises);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saved, setSaved] = useState(true);
  const [pendingRemoval, setPendingRemoval] = useState<WorkoutExerciseRowData | null>(null);
  const [starting, setStarting] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const persistOrder = async (ordered: WorkoutExerciseRowData[]) => {
    await fetch(`/api/workouts/${workoutId}/exercises/reorder`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: ordered.map((e) => e.id) }),
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setExercises((current) => {
      const oldIndex = current.findIndex((e) => e.id === active.id);
      const newIndex = current.findIndex((e) => e.id === over.id);
      const next = arrayMove(current, oldIndex, newIndex);
      persistOrder(next);
      return next;
    });
  };

  const handleMove = (id: string, direction: "up" | "down") => {
    setExercises((current) => {
      const index = current.findIndex((e) => e.id === id);
      const newIndex = direction === "up" ? index - 1 : index + 1;
      if (newIndex < 0 || newIndex >= current.length) return current;
      const next = arrayMove(current, index, newIndex);
      persistOrder(next);
      return next;
    });
  };

  const handleRename = async () => {
    setSaved(false);
    const response = await fetch(`/api/workouts/${workoutId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description: description || null }),
    });
    setSaved(response.ok);
  };

  const handleAddExercise = async (exerciseId: string) => {
    const response = await fetch(`/api/workouts/${workoutId}/exercises`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseId }),
    });
    if (!response.ok) {
      toast.error("Could not add this exercise");
      return;
    }
    const { workoutExercise } = await response.json();
    setExercises((current) => [...current, workoutExercise]);
    toast.success(`${workoutExercise.exercise.name} added`);
  };

  const handleSavePrescription = async (id: string, value: Prescription) => {
    const response = await fetch(`/api/workouts/${workoutId}/exercises/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value),
    });
    if (response.ok) {
      const { workoutExercise } = await response.json();
      setExercises((current) => current.map((e) => (e.id === id ? workoutExercise : e)));
      setEditingId(null);
      toast.success("Prescription updated");
    } else {
      toast.error("Could not save changes");
    }
  };

  const confirmRemove = async () => {
    const item = pendingRemoval;
    if (!item) return;
    setPendingRemoval(null);
    setExercises((current) => current.filter((e) => e.id !== item.id));
    const response = await fetch(`/api/workouts/${workoutId}/exercises/${item.id}`, { method: "DELETE" });
    if (response.ok) {
      toast(`Removed ${item.exercise.name}`, {
        action: { label: "Undo", onClick: () => handleUndoRemove(item) },
      });
    } else {
      toast.error("Could not remove exercise");
    }
  };

  const handleUndoRemove = async (item: WorkoutExerciseRowData) => {
    const response = await fetch(`/api/workouts/${workoutId}/exercises`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        exerciseId: item.exercise.id,
        targetSets: item.targetSets,
        targetRepMin: item.targetRepMin,
        targetRepMax: item.targetRepMax,
        targetWeight: item.targetWeight,
        restSeconds: item.restSeconds,
      }),
    });
    if (response.ok) {
      const { workoutExercise } = await response.json();
      setExercises((current) => [...current, workoutExercise]);
    }
  };

  const handleStart = async () => {
    setStarting(true);
    const response = await fetch(`/api/workouts/${workoutId}/start`, { method: "POST" });
    setStarting(false);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      toast.error(data.error ?? "Could not start workout");
      return;
    }
    const { session } = await response.json();
    router.push(`/workout/session/${session.id}`);
  };

  const editingItem = exercises.find((e) => e.id === editingId);

  return (
    <div className="pb-24 md:pb-8">
      <div className="mb-5 flex flex-col gap-1.5">
        <WorkoutOriginBadge origin={origin} className="mx-1" />
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }}
          onBlur={handleRename}
          aria-label="Workout name"
          className="rounded-lg border border-transparent bg-transparent px-1 text-2xl font-bold tracking-tight text-foreground transition-colors hover:border-border focus:border-primary focus:bg-card focus:outline-none sm:text-3xl"
        />
        <input
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            setSaved(false);
          }}
          onBlur={handleRename}
          placeholder="Add a description..."
          aria-label="Workout description"
          className="rounded-lg border border-transparent bg-transparent px-1 text-sm text-muted-foreground transition-colors hover:border-border focus:border-primary focus:bg-card focus:outline-none"
        />
        <p className="flex items-center gap-1 px-1 text-xs font-medium text-muted-foreground">
          {saved ? (
            <>
              <Check className="size-3.5 text-success" aria-hidden />
              All changes saved
            </>
          ) : (
            <>
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
              Saving...
            </>
          )}
        </p>
      </div>

      <div className="mb-5">
        <ScheduleWeekdaysPicker workoutId={workoutId} initialWeekdays={initialScheduledWeekdays} />
      </div>

      {exercises.length === 0 ? (
        <EmptyState
          icon={Dumbbell}
          title="No exercises yet"
          description="Add exercises from the library to build this workout."
          action={
            <Button onClick={() => setPickerOpen(true)}>
              <Plus aria-hidden />
              Add Exercise
            </Button>
          }
        />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={exercises.map((e) => e.id)} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col gap-2">
              {exercises.map((item, index) => (
                <WorkoutExerciseRow
                  key={item.id}
                  item={item}
                  index={index}
                  total={exercises.length}
                  workoutId={workoutId}
                  onEdit={() => setEditingId(item.id)}
                  onRemove={() => setPendingRemoval(item)}
                  onMove={(dir) => handleMove(item.id, dir)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {exercises.length > 0 && (
        <button
          onClick={() => setPickerOpen(true)}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-3 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <Plus className="size-4" aria-hidden />
          Add Exercise
        </button>
      )}

      {exercises.length > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-border bg-background/95 p-3 backdrop-blur-lg md:static md:mt-6 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
          <Magnetic className="mx-auto w-full max-w-2xl">
            <Button size="lg" className="w-full" onClick={handleStart} disabled={starting}>
              {starting ? <Loader2 className="animate-spin" /> : <Play />}
              {starting ? "Starting..." : "Start Workout"}
            </Button>
          </Magnetic>
        </div>
      )}

      <AlertDialog open={!!pendingRemoval} onOpenChange={(open) => !open && setPendingRemoval(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {pendingRemoval?.exercise.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This only removes it from this workout template. Your history and progress for this exercise are
              never affected, and you can undo this right after.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemove} className="bg-destructive text-white hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {editingItem && (
        <EditPrescriptionSheet
          exerciseName={editingItem.exercise.name}
          trackingType={editingItem.exercise.trackingType}
          initial={{
            targetSets: editingItem.targetSets,
            targetRepMin: editingItem.targetRepMin,
            targetRepMax: editingItem.targetRepMax,
            targetWeight: editingItem.targetWeight,
            restSeconds: editingItem.restSeconds,
            notes: null,
          }}
          onClose={() => setEditingId(null)}
          onSave={(value) => handleSavePrescription(editingItem.id, value)}
        />
      )}

      {pickerOpen && (
        <ExercisePickerDialog
          onClose={() => setPickerOpen(false)}
          onAdd={async (exerciseId) => {
            await handleAddExercise(exerciseId);
          }}
        />
      )}
    </div>
  );
}
