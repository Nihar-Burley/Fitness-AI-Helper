"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Copy, Archive, Play, Pencil } from "lucide-react";
import { Button, LinkButton } from "@/components/ui/Button";

export interface WorkoutListData {
  id: string;
  name: string;
  dayLabel: string | null;
  exerciseCount: number;
  estimatedMinutes: number;
}

export function WorkoutListItem({ workout }: { workout: WorkoutListData }) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [archived, setArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (archived) return null;

  const handleStart = async () => {
    if (workout.exerciseCount === 0) {
      router.push(`/workouts/${workout.id}`);
      return;
    }
    setStarting(true);
    setError(null);
    const response = await fetch(`/api/workouts/${workout.id}/start`, { method: "POST" });
    setStarting(false);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error ?? "Could not start workout");
      return;
    }
    const { session } = await response.json();
    router.push(`/workout/session/${session.id}`);
  };

  const handleDuplicate = async () => {
    const response = await fetch(`/api/workouts/${workout.id}/duplicate`, { method: "POST" });
    if (response.ok) router.refresh();
  };

  const handleArchive = async () => {
    if (!confirm(`Archive "${workout.name}"? You can restore it later from the database if needed.`)) return;
    const response = await fetch(`/api/workouts/${workout.id}`, { method: "DELETE" });
    if (response.ok) {
      setArchived(true);
      router.refresh();
    }
  };

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link href={`/workouts/${workout.id}`} className="font-semibold text-slate-900 hover:text-orange-700 dark:text-white dark:hover:text-orange-300">
            {workout.name}
          </Link>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {workout.dayLabel ? `${workout.dayLabel} · ` : ""}
            {workout.exerciseCount} exercise{workout.exerciseCount === 1 ? "" : "s"}
            {workout.exerciseCount > 0 ? ` · ~${workout.estimatedMinutes} min` : ""}
          </p>
        </div>
      </div>

      {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={handleStart} disabled={starting}>
          <Play className="size-4" aria-hidden />
          {starting ? "Starting..." : "Start"}
        </Button>
        <LinkButton href={`/workouts/${workout.id}`} variant="outline" size="sm">
          <Pencil className="size-4" aria-hidden />
          Edit
        </LinkButton>
        <Button variant="outline" size="sm" onClick={handleDuplicate}>
          <Copy className="size-4" aria-hidden />
          Duplicate
        </Button>
        <Button variant="ghost" size="sm" onClick={handleArchive}>
          <Archive className="size-4" aria-hidden />
          Archive
        </Button>
      </div>
    </li>
  );
}
