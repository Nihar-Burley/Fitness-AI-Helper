"use client";

import { useId } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronRight, GripVertical, Minus, Timer } from "lucide-react";

import type { BuilderExercise } from "@/lib/workouts/builder";
import { restLabel, targetLabel } from "@/lib/workouts/labels";
import { cn } from "@/lib/utils";
import { ExercisePicture } from "./ExerciseControls";

/** One dot per set, capped so a 20-set finisher still fits on a phone. */
const MAX_DOTS = 10;

function SetDots({ sets }: { sets: number }) {
  return (
    <span aria-hidden className="mr-1 inline-flex gap-[3px] align-middle">
      {Array.from({ length: Math.min(sets, MAX_DOTS) }, (_, i) => (
        <span key={i} className="size-2 rounded-full bg-primary" />
      ))}
    </span>
  );
}

function Node({
  exercise,
  index,
  isLast,
  editing,
  selected,
  onSelect,
  onRemove,
}: {
  exercise: BuilderExercise;
  index: number;
  isLast: boolean;
  editing: boolean;
  selected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: exercise.id,
    disabled: !editing,
  });

  const body = (
    <>
      <ExercisePicture url={exercise.imageUrl} className="size-[52px] rounded-[14px]" />
      <span className="min-w-0 text-left">
        <span className="block truncate text-[15px] font-bold leading-tight">{exercise.name}</span>
        <span className="block text-[13px] tabular-nums">
          <SetDots sets={exercise.targetSets} />
          <span className="sr-only">
            {exercise.targetSets} {exercise.targetSets === 1 ? "set" : "sets"} of{" "}
          </span>
          {targetLabel(exercise)}
        </span>
        <span className={cn("block text-[12.5px] tabular-nums", exercise.lastTime ? "font-bold text-primary" : "text-muted-foreground")}>
          {exercise.lastTime ? `Last: ${exercise.lastTime}` : "Not done yet"}
        </span>
      </span>
    </>
  );

  const card = cn(
    "rounded-[18px] border bg-card p-2 pr-2.5 transition-colors",
    selected && !editing && "border-2 border-primary bg-primary-soft p-[7px] pr-[9px]",
    isDragging && "shadow-pop"
  );

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("relative grid grid-cols-[30px_minmax(0,1fr)] gap-x-2.5", isDragging && "z-10")}
    >
      {!isLast && <span aria-hidden className="absolute bottom-0 left-[14px] top-[44px] w-0.5 bg-border" />}
      <span className="z-[1] mt-3.5 flex size-[30px] items-center justify-center rounded-[10px] bg-primary-soft text-[13px] font-extrabold tabular-nums text-primary">
        {index + 1}
      </span>

      {editing ? (
        <div className={cn(card, "grid grid-cols-[auto_52px_minmax(0,1fr)_auto] items-center gap-2.5")}>
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Reorder ${exercise.name}`}
            className="flex h-10 w-6 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground active:cursor-grabbing"
          >
            <GripVertical className="size-5" aria-hidden />
          </button>
          {body}
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${exercise.name}`}
            className="flex size-[30px] items-center justify-center rounded-full bg-destructive text-white transition-transform active:scale-95"
          >
            <Minus className="size-4" aria-hidden />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={selected}
          className={cn(card, "grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-2.5 hover:border-muted-foreground")}
        >
          {body}
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
        </button>
      )}

      {!isLast && (
        <span className="col-start-2 flex items-center gap-1.5 px-1 pb-2 pt-1.5 text-xs font-semibold tabular-nums text-muted-foreground">
          <Timer className="size-3.5" aria-hidden />
          {restLabel(exercise.restSeconds)}
        </span>
      )}
      {isLast && <span className="col-start-2 h-2" aria-hidden />}
    </li>
  );
}

/**
 * The workout as you'll do it (redesign round 5, design C): numbered exercises with one dot per
 * set, last time, and the rest between sets. In edit mode each gets a drag handle (also keyboard:
 * Space, arrows, Space) and a remove button.
 */
export function ExerciseTimeline({
  exercises,
  editing,
  selectedId,
  onSelect,
  onRemove,
  onReorder,
}: {
  exercises: BuilderExercise[];
  editing: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (exercise: BuilderExercise) => void;
  onReorder: (activeId: string, overId: string) => void;
}) {
  // Stable id so dnd-kit's accessibility ids match between server and client render.
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) onReorder(String(active.id), String(over.id));
  };

  return (
    <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={exercises.map((e) => e.id)} strategy={verticalListSortingStrategy}>
        <ol className="flex flex-col" aria-label="Exercises in this workout">
          {exercises.map((exercise, index) => (
            <Node
              key={exercise.id}
              exercise={exercise}
              index={index}
              isLast={index === exercises.length - 1}
              editing={editing}
              selected={selectedId === exercise.id}
              onSelect={() => onSelect(exercise.id)}
              onRemove={() => onRemove(exercise)}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}
