"use client";

import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import { Dumbbell, Loader2, Play, Plus } from "lucide-react";

import type { FeaturedWorkout } from "@/lib/home/dashboard";
import type { ActiveSessionSummary } from "@/lib/workouts/unfinishedSessions";
import { useStartWorkout } from "@/lib/hooks/useStartWorkout";
import { cn } from "@/lib/utils";

interface TodayHeroProps {
  featured: FeaturedWorkout | null;
  activeSession: Pick<ActiveSessionSummary, "id" | "workoutName" | "setCount"> | null;
  firstName: string | null;
  /** ISO date of "now" on the server, so labels match the schedule the server used. */
  nowIso: string;
}

function eyebrow(featured: FeaturedWorkout, now: Date) {
  const today = format(now, "EEEE");
  if (featured.doneToday) return `Done today · ${today}`;
  switch (featured.reason) {
    case "today":
      return `Today · ${today}`;
    case "next":
      return featured.nextDate ? `Next up · ${format(featured.nextDate, "EEEE")}` : "Next up";
    case "recent":
      return "Your last workout";
    case "latest":
      return "Your workout";
  }
}

const panel = "relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground sm:p-7";
const ring = "pointer-events-none absolute -z-10 size-[220px] rounded-full border-[34px] border-current opacity-[0.08]";
const heroButton =
  "flex h-[54px] w-full items-center justify-center gap-2 rounded-[18px] bg-primary-foreground text-base font-extrabold text-primary transition-transform active:scale-[0.98] disabled:opacity-70 sm:w-[260px]";

function Figure({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <p className="font-heading text-[26px] font-bold leading-none tabular-nums sm:text-[28px]">{value}</p>
      <p className="mt-1 text-[12.5px] opacity-80">{label}</p>
    </div>
  );
}

function ExerciseFace({ imageUrl, className }: { imageUrl: string | null; className?: string }) {
  return (
    <span className={cn("relative flex items-center justify-center overflow-hidden bg-media text-media-foreground", className)}>
      {imageUrl ? (
        <Image src={imageUrl} alt="" fill sizes="112px" className="object-contain" />
      ) : (
        <Dumbbell className="size-1/2 opacity-60" aria-hidden />
      )}
    </span>
  );
}

export function TodayHero({ featured, activeSession, firstName, nowIso }: TodayHeroProps) {
  const now = new Date(nowIso);
  const { start, startingId } = useStartWorkout();
  const greeting = firstName ? `Hi, ${firstName}` : "Welcome back";

  if (activeSession) {
    return (
      <section className={panel} aria-labelledby="today-title">
        <span aria-hidden className={cn(ring, "-right-16 -top-16")} />
        <p className="text-[13px] font-semibold opacity-85">
          <span className="hidden md:inline">{greeting} · </span>Unfinished workout
        </p>
        <h1 id="today-title" className="mt-1 text-[32px] font-bold leading-tight sm:text-[44px]">
          {activeSession.workoutName}
        </h1>
        <p className="mt-2 text-[15px] tabular-nums opacity-85">
          {activeSession.setCount === 0
            ? "No sets logged yet. Pick up where you left off."
            : `${activeSession.setCount} ${activeSession.setCount === 1 ? "set" : "sets"} logged so far. Pick up where you left off.`}
        </p>
        <Link href={`/workout/session/${activeSession.id}`} className={cn(heroButton, "mt-5")}>
          <Play className="size-5 fill-current" aria-hidden />
          Resume workout
        </Link>
      </section>
    );
  }

  if (!featured) {
    return (
      <section className={panel} aria-labelledby="today-title">
        <span aria-hidden className={cn(ring, "-right-16 -top-16")} />
        <p className="text-[13px] font-semibold opacity-85">
          <span className="hidden md:inline">{greeting} · </span>Getting started
        </p>
        <h1 id="today-title" className="mt-1 text-[30px] font-bold leading-tight sm:text-[40px]">
          Build your first workout
        </h1>
        <p className="mt-2 max-w-md text-[15px] opacity-85">
          Start from a ready-made plan, or pick your own exercises. It takes about a minute.
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Link href="/workouts/templates" className={heroButton}>
            Browse plans
          </Link>
          <Link
            href="/workouts/new"
            className="flex h-[54px] items-center justify-center gap-2 rounded-[18px] border-2 border-primary-foreground/40 px-6 font-bold hover:border-primary-foreground"
          >
            <Plus className="size-5" aria-hidden />
            Build my own
          </Link>
        </div>
      </section>
    );
  }

  const starting = startingId === featured.id;
  const faces = featured.exercises.slice(0, 3);
  const empty = featured.exerciseCount === 0;

  return (
    <section className={cn(panel, "lg:grid lg:grid-cols-[1fr_auto] lg:items-end lg:gap-6")} aria-labelledby="today-title">
      <span aria-hidden className={cn(ring, "-right-16 -top-16 lg:left-[52%] lg:right-auto lg:-top-24")} />
      <div>
        <p className="text-[13px] font-semibold opacity-85">
          <span className="hidden md:inline">{greeting} · </span>
          {eyebrow(featured, now)}
        </p>
        <h1 id="today-title" className="mt-1 text-[34px] font-bold leading-[1.1] sm:text-[46px]">
          <Link href={`/workouts/${featured.id}`} className="hover:underline hover:decoration-2 hover:underline-offset-4">
            {featured.name}
          </Link>
        </h1>

        <div className="mt-4 flex items-end justify-between gap-4">
          {empty ? (
            <p className="text-[15px] opacity-85">No exercises yet. Add a few to start.</p>
          ) : (
            <div className="flex gap-4 sm:gap-6">
              <Figure value={featured.exerciseCount} label={featured.exerciseCount === 1 ? "exercise" : "exercises"} />
              <Figure value={featured.setCount} label="sets" />
              <Figure value={featured.minutes} label="minutes" />
            </div>
          )}
          {faces.length > 0 && (
            <div className="flex lg:hidden" aria-hidden>
              {faces.map((e, i) => (
                <ExerciseFace
                  key={e.id}
                  imageUrl={e.imageUrl}
                  className={cn("size-[34px] rounded-full border-[3px] border-primary", i > 0 && "-ml-3")}
                />
              ))}
            </div>
          )}
        </div>

        {empty ? (
          <Link href={`/workouts/${featured.id}`} className={cn(heroButton, "mt-5")}>
            <Plus className="size-5" aria-hidden />
            Add exercises
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => void start(featured.id, featured.exerciseCount)}
            disabled={startingId !== null}
            className={cn(heroButton, "mt-5")}
          >
            {starting ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Play className="size-5 fill-current" aria-hidden />}
            {starting ? "Starting…" : featured.doneToday ? "Start again" : "Start workout"}
          </button>
        )}
      </div>

      {faces.length > 0 && (
        <ul className="hidden gap-2.5 lg:flex" aria-label="Exercises in this workout">
          {faces.map((e) => (
            <li key={e.id} className="w-24 text-center xl:w-28">
              <Link href={`/exercises/${e.slug}`} className="group flex flex-col items-center gap-1.5">
                <ExerciseFace imageUrl={e.imageUrl} className="size-24 rounded-[18px] xl:size-28" />
                <span className="line-clamp-2 text-[12.5px] font-semibold leading-tight group-hover:underline">{e.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
