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
import { Plus, Play, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Dumbbell } from "lucide-react";
import { WorkoutExerciseRow, type WorkoutExerciseRowData } from "./WorkoutExerciseRow";
import { EditPrescriptionSheet, type Prescription } from "./EditPrescriptionSheet";
import { ExercisePickerDialog } from "./ExercisePickerDialog";

interface WorkoutBuilderProps {
  workoutId: string;
  initialName: string;
  initialDescription: string | null;
  initialExercises: WorkoutExerciseRowData[];
}

export function WorkoutBuilder({ workoutId, initialName, initialDescription, initialExercises }: WorkoutBuilderProps) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription ?? "");
  const [exercises, setExercises] = useState<WorkoutExerciseRowData[]>(initialExercises);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saved, setSaved] = useState(true);
  const [undoNotice, setUndoNotice] = useState<{ item: WorkoutExerciseRowData } | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    if (!response.ok) return;
    const { workoutExercise } = await response.json();
    setExercises((current) => [...current, workoutExercise]);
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
    }
  };

  const handleRemove = async (item: WorkoutExerciseRowData) => {
    if (!confirm(`Remove ${item.exercise.name} from this workout?`)) return;
    setExercises((current) => current.filter((e) => e.id !== item.id));
    const response = await fetch(`/api/workouts/${workoutId}/exercises/${item.id}`, { method: "DELETE" });
    if (response.ok) {
      setUndoNotice({ item });
      setTimeout(() => setUndoNotice((n) => (n?.item.id === item.id ? null : n)), 6000);
    }
  };

  const handleUndoRemove = async () => {
    if (!undoNotice) return;
    const { item } = undoNotice;
    setUndoNotice(null);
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
    setError(null);
    const response = await fetch(`/api/workouts/${workoutId}/start`, { method: "POST" });
    setStarting(false);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error ?? "Could not start workout");
      return;
    }
    const { session } = await response.json();
    router.push(`/workout/session/${session.id}`);
  };

  const editingItem = exercises.find((e) => e.id === editingId);

  return (
    <div className="pb-24 md:pb-8">
      <div className="mb-4 flex flex-col gap-2">
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }}
          onBlur={handleRename}
          aria-label="Workout name"
          className="rounded-lg border border-transparent bg-transparent px-1 text-2xl font-bold text-slate-900 hover:border-slate-200 focus:border-orange-500 focus:bg-white dark:text-white dark:focus:bg-slate-900"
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
          className="rounded-lg border border-transparent bg-transparent px-1 text-sm text-slate-500 hover:border-slate-200 focus:border-orange-500 focus:bg-white dark:text-slate-400 dark:focus:bg-slate-900"
        />
        <p className="px-1 text-xs text-slate-400">{saved ? "All changes saved" : "Saving..."}</p>
      </div>

      {exercises.length === 0 ? (
        <EmptyState
          icon={Dumbbell}
          title="No exercises yet"
          description="Add exercises from the library to build this workout."
          action={
            <Button onClick={() => setPickerOpen(true)}>
              <Plus className="size-4" aria-hidden />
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
                  onRemove={() => handleRemove(item)}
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
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 py-3 text-sm font-medium text-slate-600 hover:border-orange-400 hover:text-orange-700 dark:border-slate-700 dark:text-slate-300"
        >
          <Plus className="size-4" aria-hidden />
          Add Exercise
        </button>
      )}

      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}

      {exercises.length > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-slate-200 bg-white p-3 md:static md:mt-6 md:border-0 md:bg-transparent md:p-0 dark:border-slate-800 dark:bg-slate-950">
          <Button size="lg" className="mx-auto flex w-full max-w-2xl" onClick={handleStart} disabled={starting}>
            <Play className="size-5" aria-hidden />
            {starting ? "Starting..." : "Start Workout"}
          </Button>
        </div>
      )}

      {undoNotice && (
        <div className="fixed inset-x-4 bottom-32 z-40 flex items-center justify-between rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg md:bottom-6 md:left-auto md:right-6 md:w-80">
          <span>Removed {undoNotice.item.exercise.name}</span>
          <button onClick={handleUndoRemove} className="flex items-center gap-1 font-medium text-orange-300">
            <Undo2 className="size-4" aria-hidden />
            Undo
          </button>
        </div>
      )}

      {editingItem && (
        <EditPrescriptionSheet
          exerciseName={editingItem.exercise.name}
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
