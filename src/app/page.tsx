import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { auth } from "@/lib/auth";
import { getLandingStats } from "@/lib/exercises/queries";
import { WORKOUT_TEMPLATES } from "@/lib/workouts/templates";
import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";
import { Button } from "@/components/ui/button";
import { Magnetic } from "@/components/ui/magnetic";

// A warmed near-black (not flat #0B0C0F void-black) plus one desaturated rust accent - this
// reclaims the app's real sitewide "Iron & Chalk" identity (see globals.css's --primary, hue 42)
// instead of a disconnected palette invented just for this page. Kept as local arbitrary values,
// not global tokens, since this page's exact values (and its all-dark, no-light-mode treatment)
// are deliberately its own thing - the rest of the app still respects the user's theme choice.
const INK = "#121110";
const INK_RAISED = "#1C1A18";
const IRON = "#C1481D";
const IRON_HOVER = "#A83B16";
const PAPER = "#EDE7DC";
const STEEL = "#9C968E";

const OVERLAY_GRADIENT = `linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(18,17,16,0.55) 55%, ${INK} 100%)`;

// A single small repeating noise tile, applied once at very low opacity over the whole page - the
// one bit of "material" texture standing in for the fact that this is otherwise flat color +
// photography, so it doesn't read as slick/empty.
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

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
    <div
      className="relative -mx-4 -mt-5 -mb-24 pb-24 md:-mx-6 md:-mt-8 md:-mb-12 md:pb-12"
      style={{ backgroundColor: INK, color: PAPER, "--iron": IRON, "--iron-hover": IRON_HOVER } as React.CSSProperties}
    >
      <div
        className="pointer-events-none fixed inset-0 z-40 opacity-[0.05]"
        style={{ backgroundImage: GRAIN, mixBlendMode: "overlay" }}
        aria-hidden
      />

      {/* HERO */}
      <section className="relative flex min-h-[92svh] items-end overflow-hidden sm:min-h-[100svh]">
        <Image
          src="/images/home/hero.jpg"
          alt="Athlete pressing a dumbbell overhead, back to camera, in a dark gym"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0" style={{ backgroundImage: OVERLAY_GRADIENT }} aria-hidden />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-14 sm:px-6 sm:pb-20">
          <h1
            className="max-w-2xl text-[13vw] font-black leading-[0.92] tracking-tight sm:text-7xl lg:text-8xl"
            style={{ color: PAPER }}
          >
            Train with
            <br />
            purpose.
          </h1>
          <p className="mt-5 max-w-sm text-base sm:text-lg" style={{ color: STEEL }}>
            Track your lifts, study your muscles, beat your PRs.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Magnetic className="w-full sm:w-auto">
              <Button
                asChild
                size="lg"
                className="w-full border-0 bg-[var(--iron)] text-white shadow-none hover:bg-[var(--iron-hover)] sm:w-auto"
              >
                <Link href={primaryCta.href}>
                  {primaryCta.label}
                  <ArrowRight className="size-4.5" aria-hidden />
                </Link>
              </Button>
            </Magnetic>
            <Magnetic className="w-full sm:w-auto">
              <Button
                asChild
                variant="ghost"
                size="lg"
                className="w-full border sm:w-auto"
                style={{ borderColor: "rgba(237,231,220,0.25)", color: PAPER }}
              >
                <Link href="/exercises">Browse exercises</Link>
              </Button>
            </Magnetic>
          </div>
        </div>
      </section>

      {/* STAT BAND - one framed band with hairline dividers, not three identical cards */}
      <section
        className="mx-auto max-w-6xl border-y px-5 py-10 sm:px-6 sm:py-14"
        style={{ borderColor: "rgba(237,231,220,0.12)" }}
      >
        <div className="grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0" style={{ borderColor: "rgba(237,231,220,0.12)" }}>
          <div className="py-6 first:pt-0 sm:px-8 sm:py-0 sm:first:pl-0 sm:last:pr-0">
            <p className="text-5xl font-black tabular-nums sm:text-6xl" style={{ color: PAPER }}>
              {stats.exerciseCount}
            </p>
            <p className="mt-2 max-w-[22ch] text-sm" style={{ color: STEEL }}>
              exercises, each with a muscle map and a form guide
            </p>
          </div>
          <div className="py-6 sm:px-8 sm:py-0">
            <p className="text-5xl font-black tabular-nums sm:text-6xl" style={{ color: PAPER }}>
              {WORKOUT_TEMPLATES.length}
            </p>
            <p className="mt-2 max-w-[22ch] text-sm" style={{ color: STEEL }}>
              ready-made programs, start training today
            </p>
          </div>
          <div className="py-6 last:pb-0 sm:px-8 sm:py-0 sm:first:pl-0 sm:last:pr-0">
            <p className="text-3xl font-black leading-[1.05] sm:text-4xl" style={{ color: IRON }}>
              Every PR,
              <br />
              logged automatically
            </p>
            <p className="mt-2 max-w-[24ch] text-sm" style={{ color: STEEL }}>
              log a set that beats your best and we tell you right there
            </p>
          </div>
        </div>
      </section>

      {/* LIFTING */}
      <section className="relative lg:mx-auto lg:grid lg:max-w-6xl lg:grid-cols-2 lg:items-stretch">
        <div className="relative flex min-h-[480px] items-end overflow-hidden lg:order-2 lg:min-h-[560px]">
          <Image
            src="/images/home/lifting.jpg"
            alt="Athlete gripping a barbell mid-deadlift, dark and low-lit"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-center"
          />
          <div
            className="absolute inset-0 lg:hidden"
            style={{ backgroundImage: OVERLAY_GRADIENT }}
            aria-hidden
          />
          <div
            className="absolute inset-0 hidden lg:block"
            style={{ backgroundImage: `linear-gradient(to left, rgba(18,17,16,0.35) 0%, rgba(18,17,16,0) 30%)` }}
            aria-hidden
          />

          <div className="relative z-10 p-8 lg:hidden">
            <QuoteBlock />
          </div>
        </div>

        <div
          className="hidden items-center px-10 py-16 lg:order-1 lg:flex xl:px-16"
          style={{ backgroundColor: INK_RAISED }}
        >
          <QuoteBlock large />
        </div>
      </section>

      {/* WORKOUT TEMPLATES PREVIEW */}
      <section className="mx-auto max-w-6xl py-16 sm:py-20">
        <div className="flex items-baseline justify-between px-5 sm:px-6">
          <h2 className="text-2xl font-black sm:text-3xl" style={{ color: PAPER }}>
            Workout templates
          </h2>
          <Link
            href="/workouts/templates"
            className="shrink-0 text-sm font-medium text-[var(--iron)] transition-opacity hover:opacity-80"
          >
            See all templates <ArrowRight className="ml-0.5 inline size-3.5 align-[-2px]" aria-hidden />
          </Link>
        </div>

        <div className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {previewTemplates.map((template) => (
            <Link
              key={template.id}
              href="/workouts/templates"
              className="w-[220px] shrink-0 snap-start border-t-2 p-5 transition-colors"
              style={{ borderColor: IRON, backgroundColor: INK_RAISED }}
            >
              <p className="font-bold" style={{ color: PAPER }}>
                {template.name}
              </p>
              <div
                className="mt-4 flex items-baseline justify-between border-t pt-3 text-xs tabular-nums"
                style={{ borderColor: "rgba(237,231,220,0.12)", color: STEEL }}
              >
                <span>{template.dayCount}d</span>
                <span>{template.exerciseCount}x</span>
                <span>~{template.minutes}m</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mx-auto max-w-6xl px-5 pt-10 sm:px-6">
        <div
          className="flex flex-col items-center gap-4 border-t pt-8 sm:flex-row sm:justify-between"
          style={{ borderColor: "rgba(237,231,220,0.12)" }}
        >
          <Link href="/" className="font-bold" style={{ color: PAPER }}>
            Fitness Gym Companion
          </Link>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm" style={{ color: STEEL }}>
            <Link href="/exercises" className="transition-opacity hover:opacity-70">
              Exercises
            </Link>
            <Link href="/workouts" className="transition-opacity hover:opacity-70">
              Workouts
            </Link>
            <Link href="/progress" className="transition-opacity hover:opacity-70">
              Progress
            </Link>
            <Link href="/about" className="transition-opacity hover:opacity-70">
              About
            </Link>
          </nav>
        </div>
        <p className="mt-6 pb-4 text-center text-xs sm:text-left" style={{ color: "rgba(156,150,142,0.6)" }}>
          &copy; {new Date().getFullYear()} Fitness Gym Companion.
        </p>
      </footer>
    </div>
  );

  function QuoteBlock({ large = false }: { large?: boolean }) {
    return (
      <div className="max-w-sm">
        <span
          className="block font-black leading-none"
          style={{ color: IRON, fontSize: large ? "5rem" : "3.5rem", opacity: 0.35 }}
          aria-hidden
        >
          &ldquo;
        </span>
        <p className={large ? "-mt-6 text-3xl font-bold xl:text-4xl" : "-mt-4 text-xl font-bold"} style={{ color: PAPER }}>
          Nobody&rsquo;s counting the fifth set. You are.
        </p>
        <Magnetic className="mt-7 inline-block">
          <Button
            asChild
            size={large ? "lg" : "default"}
            className="border-0 bg-[var(--iron)] text-white shadow-none hover:bg-[var(--iron-hover)]"
          >
            <Link href="/progress">
              View your progress
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
        </Magnetic>
      </div>
    );
  }
}
