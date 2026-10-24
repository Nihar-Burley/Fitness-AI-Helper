"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, Copy, Dumbbell, Loader2, MoreHorizontal, Pencil, Play } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useStartWorkout } from "@/lib/hooks/useStartWorkout";
import type { WorkoutCardData } from "@/lib/workouts/list";
import { CARD_PICTURES } from "@/lib/workouts/list";
import { cn } from "@/lib/utils";

function OriginLabel({ origin }: { origin: WorkoutCardData["origin"] }) {
  // Names repeat ("Full Body" built by hand and from a plan), so where a workout came from stays visible.
  const own = origin.kind === "custom";
  return (
    <span
      className={cn(
        "inline-flex h-[22px] w-max max-w-full items-center truncate rounded-full px-2 text-xs font-bold",
        own ? "bg-primary-soft text-primary" : "bg-secondary text-muted-foreground"
      )}
    >
      {own ? "Your own" : `From ${origin.templateName}`}
    </span>
  );
}

function PictureStrip({ pictures, exerciseCount }: { pictures: (string | null)[]; exerciseCount: number }) {
  const slots = Array.from({ length: CARD_PICTURES }, (_, i) => (i < pictures.length ? pictures[i] : undefined));
  return (
    <div aria-hidden className="relative grid h-[92px] grid-cols-4 gap-0.5 lg:h-[120px]">
      {slots.map((url, i) => (
        <span
          key={i}
          className={cn(
            "relative flex items-center justify-center overflow-hidden bg-media text-media-foreground",
            url === undefined && "opacity-55"
          )}
        >
          {url ? (
            <Image src={url} alt="" fill sizes="(min-width: 1024px) 110px, (min-width: 640px) 25vw, 25vw" className="object-contain" />
          ) : url === null ? (
            <Dumbbell className="size-6 opacity-55" />
          ) : null}
        </span>
      ))}
      {exerciseCount > CARD_PICTURES && (
        <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-bold tabular-nums text-white">
          +{exerciseCount - CARD_PICTURES}
        </span>
      )}
    </div>
  );
}

/** Workout card (redesign round 4, design A): first exercise pictures, origin, name, facts, actions. */
export function WorkoutCard({ workout }: { workout: WorkoutCardData }) {
  const router = useRouter();
  const { start, startingId } = useStartWorkout();
  const starting = startingId === workout.id;
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archived, setArchived] = useState(false);
  const [busy, setBusy] = useState(false);

  if (archived) return null;

  const handleDuplicate = async () => {
    setBusy(true);
    const response = await fetch(`/api/workouts/${workout.id}/duplicate`, { method: "POST" }).catch(() => null);
    setBusy(false);
    if (response?.ok) {
      toast.success("Workout duplicated");
      router.refresh();
    } else {
      toast.error("Could not duplicate workout");
    }
  };

  const handleArchive = async () => {
    const response = await fetch(`/api/workouts/${workout.id}`, { method: "DELETE" }).catch(() => null);
    if (response?.ok) {
      setArchived(true);
      toast.success(`Archived "${workout.name}"`);
      router.refresh();
    } else {
      toast.error("Could not archive workout");
    }
  };

  const facts =
    workout.exerciseCount === 0
      ? "No exercises yet"
      : `${workout.exerciseCount} ${workout.exerciseCount === 1 ? "exercise" : "exercises"} · about ${workout.minutes} min`;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[22px] border bg-card shadow-card">
      <PictureStrip pictures={workout.pictures} exerciseCount={workout.exerciseCount} />
      <div className="flex flex-1 flex-col gap-[3px] px-3.5 pb-3.5 pt-3">
        <OriginLabel origin={workout.origin} />
        <h3 className="mt-1 font-heading text-lg font-semibold leading-snug">
          <Link href={`/workouts/${workout.id}`} className="hover:underline hover:underline-offset-4">
            {workout.name}
          </Link>
        </h3>
        <p className="text-[13.5px] tabular-nums text-muted-foreground">{facts}</p>
        <p className="text-[13.5px] tabular-nums text-muted-foreground">{workout.meta}</p>

        <div className="mt-auto flex gap-2 pt-2.5">
          <Button
            size="sm"
            className="flex-1 rounded-xl"
            onClick={() => void start(workout.id, workout.exerciseCount)}
            disabled={startingId !== null}
            aria-label={`Start ${workout.name}`}
          >
            {starting ? <Loader2 className="animate-spin" /> : <Play className="size-4 fill-current" />}
            {starting ? "Starting..." : "Start"}
          </Button>
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href={`/workouts/${workout.id}`} aria-label={`Edit ${workout.name}`}>
              <Pencil className="size-4" /> Edit
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-xl" aria-label={`More for ${workout.name}`} disabled={busy}>
                {busy ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => void handleDuplicate()}>
                <Copy /> Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setArchiveOpen(true)}>
                <Archive /> Archive
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <AlertDialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive &ldquo;{workout.name}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be hidden from your workout list. Its history and progress data are never affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleArchive()}>Archive</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}
