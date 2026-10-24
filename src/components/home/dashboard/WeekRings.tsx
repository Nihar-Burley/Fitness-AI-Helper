import { format } from "date-fns";
import type { WeekDay } from "@/lib/home/dashboard";
import { cn } from "@/lib/utils";

const R = 15;
const CIRCUMFERENCE = 2 * Math.PI * R;

function dayState(day: WeekDay) {
  if (day.completed > 0) return "done" as const;
  if (day.isToday && day.planned) return "today-planned" as const;
  if (day.planned && (day.isFuture || day.isToday)) return "planned" as const;
  return "rest" as const;
}

function describe(day: WeekDay) {
  const name = format(day.date, "EEEE");
  const state = dayState(day);
  const when = day.isToday ? `${name} (today)` : name;
  if (state === "done") return `${when}: ${day.completed} ${day.completed === 1 ? "workout" : "workouts"} done`;
  if (state === "today-planned" || state === "planned") return `${when}: workout planned`;
  if (day.planned) return `${when}: planned workout missed`;
  return `${when}: rest day`;
}

/** Seven rings, Monday first: full ring = trained that day, quarter arc = planned for today,
 * dot underneath = planned later this week. Each ring carries a text label for screen readers. */
export function WeekRings({ week, className }: { week: WeekDay[]; className?: string }) {
  return (
    <ol className={cn("grid grid-cols-7 gap-1 text-center", className)}>
      {week.map((day) => {
        const state = dayState(day);
        return (
          <li key={day.date.toISOString()} className="flex flex-col items-center gap-1" aria-label={describe(day)}>
            <svg viewBox="0 0 38 38" className="size-[38px]" aria-hidden>
              <circle
                cx="19"
                cy="19"
                r={R}
                fill="none"
                strokeWidth="4"
                className={state === "done" ? "stroke-primary" : "stroke-chart-muted"}
              />
              {state === "today-planned" && (
                <circle
                  cx="19"
                  cy="19"
                  r={R}
                  fill="none"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={`${CIRCUMFERENCE * 0.25} ${CIRCUMFERENCE}`}
                  transform="rotate(-90 19 19)"
                  className="stroke-primary"
                />
              )}
              <text
                x="19"
                y="23.5"
                textAnchor="middle"
                className={cn("fill-foreground text-[12px]", day.isToday ? "font-extrabold" : "font-bold")}
              >
                {format(day.date, "EEEEE")}
              </text>
            </svg>
            <span
              aria-hidden
              className={cn("size-1 rounded-full", state === "planned" && !day.isToday ? "bg-primary" : "bg-transparent")}
            />
          </li>
        );
      })}
    </ol>
  );
}
