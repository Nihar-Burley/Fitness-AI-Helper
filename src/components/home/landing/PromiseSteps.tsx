import Link from "next/link";
import { Check, Trophy, X } from "lucide-react";

import type { LandingFeaturedExercise } from "@/lib/home/landing";
import { ExerciseHeroImage } from "@/components/exercise/ExerciseHeroImage";
import { Reveal } from "@/components/ui/reveal";

function Step({ title, children, delay }: { title: string; children: React.ReactNode; delay: number }) {
  return (
    <Reveal delay={delay} distance={16} className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-card">
      <h3 className="text-[19px] font-bold">{title}</h3>
      {children}
    </Reveal>
  );
}

/** Small, clearly labelled illustration of an in-app element. Screen readers get the text below it. */
function Example({ children }: { children: React.ReactNode }) {
  return (
    <div aria-hidden className="relative flex flex-col gap-2.5">
      {children}
      <span className="absolute -top-8 right-0 text-[11px] font-semibold text-muted-foreground">Example</span>
    </div>
  );
}

// Relative weekly volumes for the Track it illustration (not user data).
const EXAMPLE_BARS = [4, 4, 24, 4, 100, 78];

/** The product promise from the PRD, each word shown with a real piece of the app. */
export function PromiseSteps({ featured, withPicturesCount }: { featured: LandingFeaturedExercise | null; withPicturesCount: number }) {
  return (
    <section aria-labelledby="promise-title">
      <h2 id="promise-title" className="sr-only">
        What the app does
      </h2>
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <Step title="See it" delay={0}>
          {featured ? (
            <>
              <div className="h-[170px] overflow-hidden rounded-[14px]">
                <ExerciseHeroImage
                  peakUrl={featured.peakUrl}
                  startUrl={featured.startUrl}
                  alt={`${featured.name} demonstration`}
                  priority={false}
                  sizes="(min-width: 1280px) 300px, (min-width: 640px) 50vw, 100vw"
                  className="bg-media"
                />
              </div>
              <p className="text-sm">
                <Link href={`/exercises/${featured.slug}`} className="font-bold hover:underline">
                  {featured.name}
                </Link>
                <span className="text-muted-foreground"> · {featured.muscles.join(", ")}</span>
              </p>
            </>
          ) : null}
          <p className="text-[13.5px] text-muted-foreground">
            Start and peak pictures for <span className="tabular-nums">{withPicturesCount}</span> exercises, plus the muscles each
            one works.
          </p>
        </Step>

        <Step title="Learn it" delay={0.05}>
          {featured && (
            <>
              <p className="rounded-[14px] bg-primary-soft px-3 py-2.5 text-sm">
                <span className="font-bold text-primary">Tip </span>
                {featured.quickCue}
              </p>
              {featured.mistake && (
                <p className="flex gap-2 text-[13.5px]">
                  <X className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                  <span className="sr-only">Common mistake: </span>
                  {featured.mistake}
                </p>
              )}
            </>
          )}
          <p className="text-[13.5px] text-muted-foreground">Form tips and common mistakes, short enough to read between sets.</p>
        </Step>

        <Step title="Lift it" delay={0.1}>
          <div className="mt-6">
            <Example>
              <div className="flex items-center gap-3 rounded-2xl bg-secondary px-3.5 py-3">
                <span className="flex size-[30px] items-center justify-center rounded-[10px] bg-card text-[13px] font-extrabold">3</span>
                <div className="flex-1">
                  <p className="font-bold tabular-nums">60 kg × 8</p>
                  <p className="text-[12.5px] tabular-nums text-muted-foreground">Last time 57.5 kg × 8</p>
                </div>
                <Check className="size-5 text-success" />
              </div>
              <span className="flex h-11 items-center justify-center rounded-[14px] bg-primary font-bold text-primary-foreground">
                Complete set 4
              </span>
            </Example>
          </div>
          <p className="text-[13.5px] text-muted-foreground">Every set pre-filled from last time. Logs offline and syncs later.</p>
        </Step>

        <Step title="Track it" delay={0.15}>
          <div className="mt-6">
            <Example>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-[10px] bg-highlight-soft px-2.5 py-1.5 text-[13px] font-bold text-highlight">
                <Trophy className="size-4" />
                New best: 60 kg × 8
              </span>
              <div className="flex h-16 items-end gap-1.5">
                {EXAMPLE_BARS.map((h, i) => (
                  <span
                    key={i}
                    className={i === EXAMPLE_BARS.length - 1 ? "flex-1 rounded-md bg-primary" : "flex-1 rounded-md bg-chart-muted"}
                    style={{ height: h <= 4 ? "4px" : `${h}%` }}
                  />
                ))}
              </div>
            </Example>
          </div>
          <p className="text-[13.5px] text-muted-foreground">Weekly volume and personal bests, spotted for you.</p>
        </Step>
      </div>
    </section>
  );
}
