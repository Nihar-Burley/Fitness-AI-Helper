"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

  if (candidates.length === 0) return null;

  const handleReplace = async (candidateId: string) => {
    if (!replaceContext) return;
    setReplacingId(candidateId);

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
      toast.error("Could not replace this exercise. Please try again.");
      return;
    }
    toast.success("Exercise replaced");
    router.push(`/workouts/${replaceContext.workoutId}`);
  };

  return (
    <div>
      {replaceContext && (
        <p className="mb-3 text-sm text-muted-foreground">
          Can&apos;t use this equipment? Replace it in your workout - position and prescription are preserved.
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {candidates.map((candidate) => (
          <li
            key={candidate.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-accent/40"
          >
            <Link href={`/exercises/${candidate.slug}`} className="min-w-0 flex-1">
              <p className="truncate font-medium text-foreground hover:text-primary">{candidate.name}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                <Badge variant="secondary">{MUSCLE_LABELS[candidate.primaryMuscle]}</Badge>
                <Badge variant="secondary">{EQUIPMENT_LABELS[candidate.equipment[0] ?? "OTHER"]}</Badge>
                <Badge variant="secondary">{DIFFICULTY_LABELS[candidate.difficulty]}</Badge>
              </div>
            </Link>
            {replaceContext && (
              <Button
                size="sm"
                onClick={() => handleReplace(candidate.id)}
                disabled={replacingId === candidate.id}
                className="shrink-0"
              >
                <ArrowLeftRight className="size-3.5" aria-hidden />
                {replacingId === candidate.id ? "Replacing..." : "Replace"}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
