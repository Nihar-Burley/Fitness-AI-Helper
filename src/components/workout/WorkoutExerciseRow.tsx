"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ChevronUp, ChevronDown, Pencil, ArrowLeftRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
import type { MuscleGroup } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-xl border border-border bg-card p-3 transition-shadow",
        isDragging ? "z-10 opacity-90 shadow-lg" : "shadow-sm"
      )}
    >
      <div className="flex items-start gap-2">
        <button
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder ${item.exercise.name}`}
          className="mt-1 cursor-grab touch-none rounded p-1 text-muted-foreground transition-colors hover:bg-accent active:cursor-grabbing"
        >
          <GripVertical className="size-5" aria-hidden />
        </button>

        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-tight text-foreground">
            {index + 1}. {item.exercise.name}
          </p>
          <p className="text-xs text-muted-foreground">{MUSCLE_LABELS[item.exercise.primaryMuscle]}</p>
          <p className="mt-1 text-sm text-foreground/80">
            {item.targetSets} &times; {item.targetRepMin}
            {item.targetRepMax !== item.targetRepMin ? `-${item.targetRepMax}` : ""}
            {item.targetWeight ? ` @ ${item.targetWeight}kg` : ""} &middot; Rest {item.restSeconds}s
          </p>
        </div>

        <div className="flex flex-col items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onMove("up")}
            disabled={index === 0}
            aria-label={`Move ${item.exercise.name} up`}
            className="size-7 text-muted-foreground"
          >
            <ChevronUp className="size-4" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onMove("down")}
            disabled={index === total - 1}
            aria-label={`Move ${item.exercise.name} down`}
            className="size-7 text-muted-foreground"
          >
            <ChevronDown className="size-4" aria-hidden />
          </Button>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2 pl-8">
        <Button variant="outline" size="sm" onClick={onEdit} className="h-8 px-2.5 text-xs">
          <Pencil className="size-3.5" aria-hidden />
          Edit
        </Button>
        <Button asChild variant="outline" size="sm" className="h-8 px-2.5 text-xs">
          <Link href={`/exercises/${item.exercise.slug}?replaceIn=${workoutId}&at=${item.id}`}>
            <ArrowLeftRight className="size-3.5" aria-hidden />
            Replace
          </Link>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onRemove}
          className="h-8 border-destructive/30 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden />
          Remove
        </Button>
      </div>
    </li>
  );
}
