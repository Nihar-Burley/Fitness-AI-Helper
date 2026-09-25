"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight, Play, Loader2, CheckCircle2, XCircle, Clock, CalendarPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

interface CalendarWorkout {
  id: string;
  name: string;
  scheduledWeekdays: number[];
  exerciseCount: number;
  estimatedMinutes: number;
}

interface CalendarSession {
  id: string;
  workoutName: string;
  status: "IN_PROGRESS" | "COMPLETED" | "ABANDONED";
  startedAt: string;
  completedAt: string | null;
}

export function WorkoutCalendar({
  monthISO,
  todayISO,
  workouts,
  sessions,
}: {
  monthISO: string;
  todayISO: string;
  workouts: CalendarWorkout[];
  sessions: CalendarSession[];
}) {
  const router = useRouter();
  const today = new Date(todayISO);
  const monthDate = useMemo(() => new Date(monthISO), [monthISO]);
  const [selected, setSelected] = useState<Date>(isSameMonth(today, monthDate) ? today : monthDate);
  const [startingId, setStartingId] = useState<string | null>(null);

  const days = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 });
    const gridEnd = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 });
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [monthDate]);

  const scheduledFor = (day: Date) => workouts.filter((w) => w.scheduledWeekdays.includes(day.getDay()));
  const sessionsFor = (day: Date) => sessions.filter((s) => isSameDay(new Date(s.startedAt), day));

  const selectedScheduled = scheduledFor(selected);
  const selectedSessions = sessionsFor(selected);
  const selectedIsToday = isSameDay(selected, today);

  const prevMonthHref = `/workouts/calendar?month=${format(subMonths(monthDate, 1), "yyyy-MM")}`;
  const nextMonthHref = `/workouts/calendar?month=${format(addMonths(monthDate, 1), "yyyy-MM")}`;

  const handleStart = async (workoutId: string) => {
    setStartingId(workoutId);
    const response = await fetch(`/api/workouts/${workoutId}/start`, { method: "POST" });
    setStartingId(null);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      toast.error(data.error ?? "Could not start workout");
      return;
    }
    const { session } = await response.json();
    router.push(`/workout/session/${session.id}`);
  };

  return (
    <div>
      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <Button asChild variant="ghost" size="icon" aria-label="Previous month">
            <Link href={prevMonthHref}>
              <ChevronLeft className="size-4" aria-hidden />
            </Link>
          </Button>
          <p className="text-sm font-semibold text-foreground">{format(monthDate, "MMMM yyyy")}</p>
          <Button asChild variant="ghost" size="icon" aria-label="Next month">
            <Link href={nextMonthHref}>
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1">
          {days.map((day) => {
            const inMonth = isSameMonth(day, monthDate);
            const scheduled = scheduledFor(day);
            const daySessions = sessionsFor(day);
            const isSelected = isSameDay(day, selected);
            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => setSelected(day)}
                aria-pressed={isSelected}
                aria-label={format(day, "d MMMM yyyy")}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-start gap-1 rounded-lg border p-1 text-sm transition-colors",
                  inMonth ? "text-foreground" : "text-muted-foreground/40",
                  isSelected
                    ? "border-primary bg-primary/10"
                    : isToday(day)
                      ? "border-primary/40"
                      : "border-transparent hover:bg-muted/50"
                )}
              >
                <span className={cn("font-medium", isToday(day) && "text-primary")}>{format(day, "d")}</span>
                <span className="flex gap-0.5">
                  {scheduled.length > 0 && <span className="size-1.5 rounded-full bg-primary" aria-hidden />}
                  {daySessions.some((s) => s.status === "COMPLETED") && (
                    <span className="size-1.5 rounded-full bg-success" aria-hidden />
                  )}
                  {daySessions.some((s) => s.status === "IN_PROGRESS") && (
                    <span className="size-1.5 rounded-full bg-warning" aria-hidden />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="mt-4">
        <h2 className="mb-2 text-sm font-semibold text-foreground">
          {selectedIsToday ? "Today" : format(selected, "EEEE, d MMMM")}
        </h2>

        {selectedScheduled.length === 0 && selectedSessions.length === 0 ? (
          <EmptyState
            icon={CalendarPlus}
            title="Nothing on this day"
            description="Repeat a workout on this weekday from its edit page, or start any workout from My Workouts."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href="/workouts">Go to my workouts</Link>
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {selectedScheduled.map((w) => (
              <li key={w.id}>
                <Card className="flex items-center justify-between gap-3 p-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{w.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Scheduled &middot; {w.exerciseCount} exercise{w.exerciseCount === 1 ? "" : "s"} &middot; ~
                      {w.estimatedMinutes} min
                    </p>
                  </div>
                  {selectedIsToday ? (
                    <Button size="sm" onClick={() => handleStart(w.id)} disabled={startingId === w.id}>
                      {startingId === w.id ? <Loader2 className="animate-spin" /> : <Play />}
                      Start
                    </Button>
                  ) : (
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/workouts/${w.id}`}>View</Link>
                    </Button>
                  )}
                </Card>
              </li>
            ))}
            {selectedSessions.map((s) => (
              <li key={s.id}>
                <Link
                  href={s.status === "IN_PROGRESS" ? `/workout/session/${s.id}` : `/history/${s.id}`}
                  className="card-interactive flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-foreground">{s.workoutName}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(s.startedAt), "h:mm a")}</p>
                  </div>
                  {s.status === "COMPLETED" && (
                    <Badge variant="success">
                      <CheckCircle2 className="size-3" /> Completed
                    </Badge>
                  )}
                  {s.status === "ABANDONED" && (
                    <Badge variant="secondary" className="text-muted-foreground">
                      <XCircle className="size-3" /> Abandoned
                    </Badge>
                  )}
                  {s.status === "IN_PROGRESS" && (
                    <Badge variant="warning">
                      <Clock className="size-3" /> In progress
                    </Badge>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
