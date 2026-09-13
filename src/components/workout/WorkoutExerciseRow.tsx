"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ChevronUp, ChevronDown, Pencil, ArrowLeftRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
import type { MuscleGroup } from "@prisma/client";

export interface WorkoutExerciseRowData {
  id: string;
  exercise: { id: string; name: string; slug: string; primaryMuscle: MuscleGroup };
  targetSets: number;
  targetRepMin: number;
  targetRepMax: number;
  targetWeight: number | null;
  restSeconds: number;
}

export function WorkoutExerciseRow({
  item,
  index,
  total,
  workoutId,
  onEdit,
  onRemove,
  onMove,
}: {
  item: WorkoutExerciseRowData;
  index: number;
  total: number;
  workoutId: string;
  onEdit: () => void;
  onRemove: () => void;
  onMove: (direction: "up" | "down") => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-start gap-2">
        <button
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder ${item.exercise.name}`}
          className="mt-1 cursor-grab touch-none rounded p-1 text-slate-400 hover:bg-slate-100 active:cursor-grabbing dark:hover:bg-slate-800"
        >
          <GripVertical className="size-5" aria-hidden />
        </button>

        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-tight text-slate-900 dark:text-white">
            {index + 1}. {item.exercise.name}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{MUSCLE_LABELS[item.exercise.primaryMuscle]}</p>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            {item.targetSets} × {item.targetRepMin}
            {item.targetRepMax !== item.targetRepMin ? `-${item.targetRepMax}` : ""}
            {item.targetWeight ? ` @ ${item.targetWeight}kg` : ""} · Rest {item.restSeconds}s
          </p>
        </div>

        <div className="flex flex-col items-center gap-0.5">
          <button
            onClick={() => onMove("up")}
            disabled={index === 0}
            aria-label={`Move ${item.exercise.name} up`}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
          >
            <ChevronUp className="size-4" aria-hidden />
          </button>
          <button
            onClick={() => onMove("down")}
            disabled={index === total - 1}
            aria-label={`Move ${item.exercise.name} down`}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
          >
            <ChevronDown className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-2 pl-8">
        <button
          onClick={onEdit}
          className="flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Pencil className="size-3.5" aria-hidden />
          Edit
        </button>
        <Link
          href={`/exercises/${item.exercise.slug}?replaceIn=${workoutId}&at=${item.id}`}
          className="flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeftRight className="size-3.5" aria-hidden />
          Replace
        </Link>
        <button
          onClick={onRemove}
          className="flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
        >
          <Trash2 className="size-3.5" aria-hidden />
          Remove
        </button>
      </div>
    </li>
  );
}
