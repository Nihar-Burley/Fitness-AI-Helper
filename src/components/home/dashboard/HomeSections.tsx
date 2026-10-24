import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import { Dumbbell, Trophy } from "lucide-react";

import type { HomeSnapshot, MuscleShortcut, RecentExercise } from "@/lib/home/dashboard";
import { SectionHeading } from "./SectionHeading";
import { SwipeRail } from "./SwipeRail";
import { SnapshotFigures } from "./SnapshotFigures";

export function MuscleTiles({ muscles, totalExercises }: { muscles: MuscleShortcut[]; totalExercises: number }) {
  return (
    <section aria-labelledby="muscles-title">
      <SectionHeading id="muscles-title" title="What are you training today?" href="/exercises" linkLabel={`All ${totalExercises}`} />
      <SwipeRail label="Muscle groups" gridClassName="md:grid md:grid-cols-6">
        {muscles.map((m) => (
          <li key={m.label} className="shrink-0">
            <Link
              href={m.href}
              className="card-interactive flex h-[112px] w-[108px] flex-col justify-between rounded-[20px] border bg-card p-3 md:w-auto"
            >
              <span className="font-heading text-2xl font-bold tabular-nums">{m.count}</span>
              <span>
                <span className="block text-[15px] font-bold">{m.label}</span>
                <span className="block text-xs text-muted-foreground">exercises</span>
              </span>
            </Link>
          </li>
        ))}
      </SwipeRail>
    </section>
  );
}

export function RecentExercises({ items }: { items: RecentExercise[] }) {
  return (
    <section aria-labelledby="recent-title">
      <SectionHeading id="recent-title" title="Recently trained" />
      {items.length === 0 ? (
        <p className="rounded-[20px] border border-dashed p-4 text-sm text-muted-foreground">
          Exercises you log will show up here, so you can look up the how-to again in one tap.{" "}
          <Link href="/exercises" className="font-bold text-primary hover:underline">
            Browse exercises
          </Link>
        </p>
      ) : (
        <SwipeRail label="Recently trained exercises">
          {items.map((e) => (
            <li key={e.slug} className="shrink-0">
              <Link href={`/exercises/${e.slug}`} className="card-interactive block w-[150px] overflow-hidden rounded-[20px] border bg-card md:w-[176px]">
                <span className="relative flex h-[112px] items-center justify-center bg-media text-media-foreground md:h-[124px]">
                  {e.imageUrl ? (
                    <Image src={e.imageUrl} alt="" fill sizes="176px" className="object-contain" />
                  ) : (
                    <Dumbbell className="size-9 opacity-70" aria-hidden />
                  )}
                </span>
                <span className="block px-3 pb-3 pt-2.5">
                  <span className="line-clamp-2 text-sm font-bold leading-tight">{e.name}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">{e.detail}</span>
                </span>
              </Link>
            </li>
          ))}
        </SwipeRail>
      )}
    </section>
  );
}

export function SnapshotCard({ snapshot }: { snapshot: HomeSnapshot }) {
  const max = Math.max(...snapshot.weeklyVolume.map((w) => w.volume));
  return (
    <section aria-labelledby="snapshot-title" className="rounded-xl border bg-card p-[18px] shadow-card">
      <SectionHeading id="snapshot-title" title="Last 30 days" href="/progress" linkLabel="Progress" />
      {snapshot.workoutsLast30Days === 0 ? (
        <p className="text-sm text-muted-foreground">Finish a workout and your totals and weekly volume show up here.</p>
      ) : (
        <>
          <SnapshotFigures
            volume={snapshot.volumeLast30Days}
            workouts={snapshot.workoutsLast30Days}
            prs={snapshot.prsLast30Days}
          />
          <div className="mt-4">
            <div className="flex h-16 items-end gap-1.5" role="img" aria-label={`Weekly volume for the last ${snapshot.weeklyVolume.length} weeks: ${snapshot.weeklyVolume.map((w) => `week of ${w.label}, ${w.volume.toLocaleString("en-GB")} kg`).join("; ")}`}>
              {snapshot.weeklyVolume.map((w) => (
                <span
                  key={w.label}
                  className={w.isCurrent ? "flex-1 rounded-md bg-primary" : "flex-1 rounded-md bg-chart-muted"}
                  style={{ height: max > 0 && w.volume > 0 ? `${Math.max(8, (w.volume / max) * 100)}%` : "4px" }}
                />
              ))}
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground tabular-nums" aria-hidden>
              <span>{snapshot.weeklyVolume[0]?.label}</span>
              <span>This week</span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export function PersonalBests({ prs }: { prs: HomeSnapshot["recentPrs"] }) {
  if (prs.length === 0) return null;
  return (
    <section aria-labelledby="prs-title" className="rounded-xl border bg-card px-[18px] pb-2 pt-[18px] shadow-card">
      <SectionHeading id="prs-title" title="Personal bests" href="/progress" linkLabel="See all" />
      <ul>
        {prs.map((pr) => (
          <li key={pr.id} className="border-t first:border-t-0">
            <Link href={`/progress/exercise/${pr.exerciseSlug}`} className="flex items-center gap-3 py-2.5 hover:opacity-80">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-highlight-soft text-highlight">
                <Trophy className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{pr.exerciseName}</span>
                <span className="block text-[13px] tabular-nums text-muted-foreground">New best: {pr.value}</span>
              </span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{format(pr.achievedAt, "d MMM")}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
