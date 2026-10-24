"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const WEEKDAYS = [
  { value: 1, short: "Mon", long: "Monday" },
  { value: 2, short: "Tue", long: "Tuesday" },
  { value: 3, short: "Wed", long: "Wednesday" },
  { value: 4, short: "Thu", long: "Thursday" },
  { value: 5, short: "Fri", long: "Friday" },
  { value: 6, short: "Sat", long: "Saturday" },
  { value: 0, short: "Sun", long: "Sunday" },
] as const;

/** Repeat days for a workout (Monday first); each tap saves straight away. */
export function ScheduleWeekdaysPicker({
  workoutId,
  initialWeekdays,
  onChange,
  showLabel = true,
}: {
  workoutId: string;
  initialWeekdays: number[];
  onChange?: (weekdays: number[]) => void;
  /** Visible "Repeat on" label; the group is always named for screen readers. */
  showLabel?: boolean;
}) {
  const labelId = useId();
  const [selected, setSelected] = useState<number[]>(initialWeekdays);
  const [saving, setSaving] = useState(false);

  const toggleDay = async (day: number) => {
    const previous = selected;
    const next = selected.includes(day) ? selected.filter((d) => d !== day) : [...selected, day];
    setSelected(next);
    onChange?.(next);
    setSaving(true);
    const response = await fetch(`/api/workouts/${workoutId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduledWeekdays: next }),
    }).catch(() => null);
    setSaving(false);
    if (!response?.ok) {
      setSelected(previous);
      onChange?.(previous);
      toast.error("Could not update the repeat days");
    }
  };

  return (
    <div className="grid gap-1.5">
      <p id={labelId} className={cn("text-[13.5px] font-bold", !showLabel && "sr-only")}>
        Repeat on
      </p>
      <div role="group" aria-labelledby={labelId} className="flex gap-1.5">
        {WEEKDAYS.map((day) => {
          const active = selected.includes(day.value);
          return (
            <button
              key={day.value}
              type="button"
              onClick={() => void toggleDay(day.value)}
              disabled={saving}
              aria-pressed={active}
              aria-label={day.long}
              className={cn(
                "h-9 min-w-0 flex-1 rounded-full border text-[12.5px] font-bold transition-colors",
                active
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:border-muted-foreground hover:text-foreground"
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
