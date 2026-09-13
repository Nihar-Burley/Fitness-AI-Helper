"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { MUSCLE_LABELS, EQUIPMENT_LABELS, DIFFICULTY_LABELS } from "@/lib/exercises/taxonomy";
import type { Difficulty, Equipment, MuscleGroup } from "@prisma/client";

export interface SubstituteCandidate {
  id: string;
  name: string;
  slug: string;
  primaryMuscle: MuscleGroup;
  equipment: Equipment[];
  difficulty: Difficulty;
}

interface ReplaceContext {
  workoutId: string;
  workoutExerciseId: string;
}

export function SubstitutesList({
  candidates,
  replaceContext,
}: {
  candidates: SubstituteCandidate[];
  replaceContext?: ReplaceContext;
}) {
  const router = useRouter();
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (candidates.length === 0) return null;

  const handleReplace = async (candidateId: string) => {
    if (!replaceContext) return;
    setReplacingId(candidateId);
    setError(null);

    const response = await fetch(
      `/api/workouts/${replaceContext.workoutId}/exercises/${replaceContext.workoutExerciseId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exerciseId: candidateId }),
      }
    );

    setReplacingId(null);
    if (!response.ok) {
      setError("Could not replace this exercise. Please try again.");
      return;
    }
    router.push(`/workouts/${replaceContext.workoutId}`);
  };

  return (
    <div>
      {replaceContext && (
        <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
          Can&apos;t use this equipment? Replace it in your workout - position and prescription are preserved.
        </p>
      )}
      {error && <p className="mb-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      <ul className="flex flex-col gap-2">
        {candidates.map((candidate) => (
          <li
            key={candidate.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
          >
            <Link href={`/exercises/${candidate.slug}`} className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-900 hover:text-orange-700 dark:text-white dark:hover:text-orange-300">
                {candidate.name}
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                <Badge>{MUSCLE_LABELS[candidate.primaryMuscle]}</Badge>
                <Badge>{EQUIPMENT_LABELS[candidate.equipment[0] ?? "OTHER"]}</Badge>
                <Badge>{DIFFICULTY_LABELS[candidate.difficulty]}</Badge>
              </div>
            </Link>
            {replaceContext && (
              <button
                onClick={() => handleReplace(candidate.id)}
                disabled={replacingId === candidate.id}
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-medium text-white hover:bg-orange-700 disabled:opacity-60"
              >
                <ArrowLeftRight className="size-3.5" aria-hidden />
                {replacingId === candidate.id ? "Replacing..." : "Replace"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
