"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeftRight, ChevronRight, Dumbbell } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EQUIPMENT_LABELS, DIFFICULTY_LABELS } from "@/lib/exercises/taxonomy";
import type { Difficulty, Equipment, MuscleGroup } from "@prisma/client";

export interface SubstituteCandidate {
  id: string;
  name: string;
  slug: string;
  primaryMuscle: MuscleGroup;
  equipment: Equipment[];
  difficulty: Difficulty;
  media?: { url: string }[];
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
          Replace it in your workout. Its position and sets, reps and rest stay the same.
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {candidates.map((candidate) => {
          const imageUrl = candidate.media?.[0]?.url;
          return (
            <li key={candidate.id} className="card-interactive flex items-center gap-3 rounded-[20px] border bg-card p-2.5 pr-3">
              <Link href={`/exercises/${candidate.slug}`} className="group flex min-w-0 flex-1 items-center gap-3">
                <span className="relative flex size-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-media text-media-foreground">
                  {imageUrl ? <Image src={imageUrl} alt="" fill sizes="52px" className="object-contain" /> : <Dumbbell className="size-5 opacity-60" aria-hidden />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[14.5px] font-bold group-hover:underline">{candidate.name}</span>
                  <span className="block truncate text-[12.5px] text-muted-foreground">
                    {EQUIPMENT_LABELS[candidate.equipment[0] ?? "OTHER"]} · {DIFFICULTY_LABELS[candidate.difficulty]}
                  </span>
                </span>
              </Link>
              {replaceContext ? (
                <Button size="sm" onClick={() => handleReplace(candidate.id)} disabled={replacingId === candidate.id} className="shrink-0">
                  <ArrowLeftRight className="size-3.5" aria-hidden />
                  {replacingId === candidate.id ? "Replacing..." : "Replace"}
                </Button>
              ) : (
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
