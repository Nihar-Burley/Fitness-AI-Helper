import { getHomeDashboard } from "@/lib/home/dashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { PhoneHeader } from "./PhoneHeader";
import { TodayHero } from "./TodayHero";
import { WeekRings } from "./WeekRings";
import { MuscleTiles, PersonalBests, RecentExercises, SnapshotCard } from "./HomeSections";
import { SectionHeading } from "./SectionHeading";
import type { HomeDashboard as HomeData } from "@/lib/home/dashboard";

function initialsOf(name: string | null | undefined, email: string | null | undefined) {
  if (name) {
    const parts = name.trim().split(/\s+/);
    return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "U";
  }
  return email?.[0]?.toUpperCase() ?? "U";
}

function weekSummary(data: HomeData) {
  const done = data.doneThisWeek;
  const planned = data.plannedThisWeek;
  if (planned > done) return `${done} of ${planned} planned days`;
  return `${done} ${done === 1 ? "day" : "days"} trained`;
}

function WeekCard({ data, id, className }: { data: HomeData; id: string; className?: string }) {
  return (
    <section aria-labelledby={id} className={className}>
      <div className="rounded-xl border bg-card p-[18px] shadow-card">
        <SectionHeading
          id={id}
          title="This week"
          aside={<span className="text-[13px] tabular-nums text-muted-foreground">{weekSummary(data)}</span>}
        />
        <WeekRings week={data.week} />
      </div>
    </section>
  );
}

/** Signed-in Home (PRD section 24), Design B "Coach". */
export async function HomeDashboard({ userId, name, email }: { userId: string; name: string | null | undefined; email: string | null | undefined }) {
  const now = new Date();
  const data = await getHomeDashboard(userId, now);
  const greeting = data.firstName ? `Hi, ${data.firstName}` : "Welcome back";
  const subline =
    data.doneThisWeek === 0
      ? "No workouts yet this week"
      : `${data.doneThisWeek} ${data.doneThisWeek === 1 ? "day" : "days"} trained this week`;

  return (
    <div className="flex flex-col gap-6">
      <PhoneHeader initials={initialsOf(name, email)} greeting={greeting} subline={subline} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5">
        <div className="flex min-w-0 flex-col gap-6">
          <TodayHero
            featured={data.featured}
            activeSession={data.activeSession}
            firstName={data.firstName}
            nowIso={now.toISOString()}
          />
          <WeekCard data={data} id="week-title-phone" className="lg:hidden" />
          <MuscleTiles muscles={data.muscles} totalExercises={data.totalExercises} />
          <RecentExercises items={data.recentExercises} />
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <WeekCard data={data} id="week-title-desktop" className="hidden lg:block" />
          <SnapshotCard snapshot={data.snapshot} />
          <PersonalBests prs={data.snapshot.recentPrs} />
        </div>
      </div>
    </div>
  );
}

export function HomeDashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading your home screen">
      <div className="flex items-center gap-3 md:hidden">
        <Skeleton className="size-10 rounded-[14px]" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3.5 w-44" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5">
        <div className="flex flex-col gap-6">
          <Skeleton className="h-[270px] rounded-2xl" />
          <div className="flex gap-2.5 overflow-hidden">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-[112px] w-[108px] shrink-0 rounded-[20px]" />
            ))}
          </div>
          <div className="flex gap-2.5 overflow-hidden">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-[170px] w-[150px] shrink-0 rounded-[20px]" />
            ))}
          </div>
        </div>
        <div className="hidden flex-col gap-5 lg:flex">
          <Skeleton className="h-[130px] rounded-xl" />
          <Skeleton className="h-[200px] rounded-xl" />
          <Skeleton className="h-[190px] rounded-xl" />
        </div>
      </div>
    </div>
  );
}
