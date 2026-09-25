"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const WEEKDAYS = [
  { value: 1, short: "Mon" },
  { value: 2, short: "Tue" },
  { value: 3, short: "Wed" },
  { value: 4, short: "Thu" },
  { value: 5, short: "Fri" },
  { value: 6, short: "Sat" },
  { value: 0, short: "Sun" },
] as const;

export function ScheduleWeekdaysPicker({
  workoutId,
  initialWeekdays,
}: {
  workoutId: string;
  initialWeekdays: number[];
}) {
  const [selected, setSelected] = useState<number[]>(initialWeekdays);
  const [saving, setSaving] = useState(false);

  const toggleDay = async (day: number) => {
    const next = selected.includes(day) ? selected.filter((d) => d !== day) : [...selected, day];
    setSelected(next);
    setSaving(true);
    const response = await fetch(`/api/workouts/${workoutId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduledWeekdays: next }),
    });
    setSaving(false);
    if (!response.ok) {
      setSelected(selected);
      toast.error("Could not update schedule");
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <p className="flex items-center gap-1.5 px-1 text-xs font-medium text-muted-foreground">
        <CalendarDays className="size-3.5" aria-hidden />
        Repeat on
      </p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Repeat this workout on">
        {WEEKDAYS.map((day) => {
          const active = selected.includes(day.value);
          return (
            <button
              key={day.value}
              type="button"
              onClick={() => toggleDay(day.value)}
              disabled={saving}
              aria-pressed={active}
              className={cn(
                "min-h-9 min-w-9 rounded-full border px-3 text-xs font-semibold transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-transparent text-muted-foreground hover:border-primary/50 hover:text-foreground"
              )}
            >
              {day.short}
            </button>
          );
        })}
      </div>
    </div>
  );
}
