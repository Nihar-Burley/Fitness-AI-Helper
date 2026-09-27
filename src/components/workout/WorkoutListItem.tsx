"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Copy, Archive, Play, Pencil, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { WorkoutOriginBadge, type WorkoutOrigin } from "./WorkoutOriginBadge";

export interface WorkoutListData {
  id: string;
  name: string;
  dayLabel: string | null;
  exerciseCount: number;
  estimatedMinutes: number;
  origin: WorkoutOrigin;
}

export function WorkoutListItem({ workout }: { workout: WorkoutListData }) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [archived, setArchived] = useState(false);

  if (archived) return null;

  const handleStart = async () => {
    if (workout.exerciseCount === 0) {
      router.push(`/workouts/${workout.id}`);
      return;
    }
    setStarting(true);
    const response = await fetch(`/api/workouts/${workout.id}/start`, { method: "POST" });
    setStarting(false);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      toast.error(data.error ?? "Could not start workout");
      return;
    }
    const { session } = await response.json();
    router.push(`/workout/session/${session.id}`);
  };

  const handleDuplicate = async () => {
    const response = await fetch(`/api/workouts/${workout.id}/duplicate`, { method: "POST" });
    if (response.ok) {
      toast.success("Workout duplicated");
      router.refresh();
    } else {
      toast.error("Could not duplicate workout");
    }
  };

  const handleArchive = async () => {
    const response = await fetch(`/api/workouts/${workout.id}`, { method: "DELETE" });
    if (response.ok) {
      setArchived(true);
      toast.success(`Archived "${workout.name}"`);
      router.refresh();
    } else {
      toast.error("Could not archive workout");
    }
  };

  return (
    <Card
      className={cn(
        "card-interactive border-l-4 p-4",
        workout.origin.kind === "custom" ? "border-l-primary" : "border-l-muted-foreground/40"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <WorkoutOriginBadge origin={workout.origin} className="mb-1.5" />
          <Link href={`/workouts/${workout.id}`} className="block font-heading text-[17px] font-semibold text-foreground hover:underline hover:underline-offset-4">
            {workout.name}
          </Link>
          <p className="text-sm text-muted-foreground">
            {workout.dayLabel ? `${workout.dayLabel} · ` : ""}
            {workout.exerciseCount} exercise{workout.exerciseCount === 1 ? "" : "s"}
            {workout.exerciseCount > 0 ? ` · ~${workout.estimatedMinutes} min` : ""}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={handleStart} disabled={starting}>
          {starting ? <Loader2 className="animate-spin" /> : <Play />}
          {starting ? "Starting..." : "Start"}
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={`/workouts/${workout.id}`}>
            <Pencil /> Edit
          </Link>
        </Button>
        <Button variant="outline" size="sm" onClick={handleDuplicate}>
          <Copy /> Duplicate
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive">
              <Archive /> Archive
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Archive &ldquo;{workout.name}&rdquo;?</AlertDialogTitle>
              <AlertDialogDescription>
                It will be hidden from your workout list. Its history and progress data are never affected.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleArchive}>Archive</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Card>
  );
}
