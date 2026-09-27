import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { auth } from "@/lib/auth";
import { getLandingStats } from "@/lib/exercises/queries";
import { WORKOUT_TEMPLATES } from "@/lib/workouts/templates";
import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";
import { Button } from "@/components/ui/button";

// Uses the app's theme tokens (light/dark and the user's app colour) like every other page. The
// only fixed colours are the dark scrim over the hero photo, which keeps its white text readable.
const PHOTO_SCRIM = "linear-gradient(to bottom, rgb(0 0 0 / 0.05) 0%, rgb(0 0 0 / 0.45) 55%, rgb(0 0 0 / 0.78) 100%)";

function templateDurationMinutes(exercises: { targetSets?: number; restSeconds?: number }[]) {
  return estimateWorkoutMinutes(exercises.map((e) => ({ targetSets: e.targetSets ?? 3, restSeconds: e.restSeconds ?? 90 })));
}

export default async function Home() {
  const session = await auth();
  const isAuthed = Boolean(session?.user);

  // Real data, fetched server-side - no client waterfall.
  const stats = await getLandingStats();
  const previewTemplates = WORKOUT_TEMPLATES.slice(0, 4).map((t) => ({
    id: t.id,
    name: t.name,
    dayCount: t.workouts.length,
    exerciseCount: t.workouts[0].exercises.length,
    minutes: templateDurationMinutes(t.workouts[0].exercises),
  }));

  const primaryCta = isAuthed
    ? { label: "Continue training", href: "/workouts" }
    : { label: "Start training", href: "/register" };

  return (
    <div className="flex flex-col gap-10 pb-6">
      {/* HERO: photo card with the one primary action */}
      <section className="relative flex min-h-[70svh] items-end overflow-hidden rounded-2xl sm:min-h-[560px]">
        <Image
          src="/images/home/hero.jpg"
          alt="Athlete pressing a dumbbell overhead, back to camera, in a gym"
          fill
          priority
          sizes="(min-width: 1600px) 1600px, 100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0" style={{ backgroundImage: PHOTO_SCRIM }} aria-hidden />
        <div className="relative z-10 w-full p-6 sm:p-10">
          <h1 className="max-w-2xl text-5xl font-bold leading-[1.05] text-white sm:text-6xl">Train with purpose.</h1>
          <p className="mt-4 max-w-md text-lg text-white/85">Log your sets, learn every exercise, and see yourself get stronger.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href={primaryCta.href}>
                {primaryCta.label}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full border-white/40 bg-white/10 text-white hover:border-white hover:bg-white/15 sm:w-auto">
              <Link href="/exercises">Browse exercises</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* WHAT YOU GET: three plain facts from real data */}
      <section className="grid gap-3 sm:grid-cols-3" aria-label="What's inside">
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <p className="font-heading text-[34px] font-bold tabular-nums leading-none text-foreground">{stats.exerciseCount}</p>
          <p className="mt-2 text-muted-foreground">exercises, each with a muscle map and a how-to guide</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <p className="font-heading text-[34px] font-bold tabular-nums leading-none text-foreground">{WORKOUT_TEMPLATES.length}</p>
          <p className="mt-2 text-muted-foreground">ready-made plans, so you can start today</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <p className="font-heading text-[21px] font-semibold leading-tight text-highlight">Every personal best, spotted for you</p>
          <p className="mt-2 text-muted-foreground">Beat your best set and we tell you right away.</p>
        </div>
      </section>

      {/* PROGRESS PROMPT */}
      <section className="grid overflow-hidden rounded-2xl border bg-card shadow-card lg:grid-cols-2">
        <div className="flex flex-col justify-center gap-5 p-6 sm:p-10">
          <p className="font-heading text-2xl font-semibold leading-snug text-foreground sm:text-3xl">
            Nobody&rsquo;s counting the fifth set. You are.
          </p>
          <Button asChild variant="secondary" className="w-fit">
            <Link href="/progress">
              See your progress
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
        <div className="relative min-h-[280px] lg:min-h-[400px]">
          <Image
            src="/images/home/lifting.jpg"
            alt="Athlete gripping a barbell mid-deadlift"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-center"
          />
        </div>
      </section>

      {/* READY-MADE PLANS */}
      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-[21px] font-semibold text-foreground">Ready-made plans</h2>
          <Link href="/workouts/templates" className="shrink-0 rounded-md px-2 py-1 text-[15px] font-bold text-primary hover:bg-primary-soft">
            See all plans
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {previewTemplates.map((template) => (
            <Link
              key={template.id}
              href="/workouts/templates"
              className="card-interactive flex flex-col gap-2 rounded-xl border bg-card p-5 shadow-card"
            >
              <p className="font-heading text-[17px] font-semibold text-foreground">{template.name}</p>
              <p className="text-sm text-muted-foreground">
                {template.dayCount} {template.dayCount === 1 ? "day" : "days"} a week · {template.exerciseCount} exercises ·
                about {template.minutes} min
              </p>
            </Link>
          ))}
        </div>
      </section>

      <footer className="flex flex-col items-start gap-4 border-t pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="font-heading font-bold text-foreground">
          Gym Companion
        </Link>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/exercises" className="hover:text-foreground">Exercises</Link>
          <Link href="/workouts" className="hover:text-foreground">Workouts</Link>
          <Link href="/progress" className="hover:text-foreground">Progress</Link>
          <Link href="/about" className="hover:text-foreground">About</Link>
        </nav>
        <p>&copy; {new Date().getFullYear()} Fitness Gym Companion</p>
      </footer>
    </div>
  );
}
