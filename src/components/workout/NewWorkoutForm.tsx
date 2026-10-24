"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ClipboardList, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** Monday first; values match Workout.scheduledWeekdays (0 = Sunday, JS Date#getDay). */
const WEEKDAYS = [
  { value: 1, short: "Mon", long: "Monday" },
  { value: 2, short: "Tue", long: "Tuesday" },
  { value: 3, short: "Wed", long: "Wednesday" },
  { value: 4, short: "Thu", long: "Thursday" },
  { value: 5, short: "Fri", long: "Friday" },
  { value: 6, short: "Sat", long: "Saturday" },
  { value: 0, short: "Sun", long: "Sunday" },
] as const;

/**
 * New workout (redesign round 4, design A): name, optional repeat days, day label and notes folded
 * away. Creating opens the builder so exercises can be added straight away. Limits match
 * createWorkoutSchema; the API validates again.
 */
export function NewWorkoutForm({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const id = useId();
  const [name, setName] = useState("");
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [showMore, setShowMore] = useState(false);
  const [dayLabel, setDayLabel] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleDay = (day: number) =>
    setWeekdays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give your workout a name.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/workouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          dayLabel: dayLabel.trim() || undefined,
          description: description.trim() || undefined,
          scheduledWeekdays: weekdays.length > 0 ? weekdays : undefined,
        }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const { workout } = (await response.json()) as { workout: { id: string } };
      onNavigate?.();
      router.push(`/workouts/${workout.id}`);
    } catch {
      setLoading(false);
      toast.error("Could not create the workout. Check your connection and try again.");
    }
  };

  const detailsId = `${id}-details`;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-name`}>Name</Label>
        <Input
          id={`${id}-name`}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g. Push Day"
          maxLength={100}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-name-error` : undefined}
        />
        {error && (
          <p id={`${id}-name-error`} className="text-sm font-semibold text-destructive">
            {error}
          </p>
        )}
      </div>

      <div className="grid gap-1.5">
        <p id={`${id}-days`} className="text-sm font-bold">
          Repeat on <span className="font-medium text-muted-foreground">(optional)</span>
        </p>
        <div role="group" aria-labelledby={`${id}-days`} className="flex gap-1.5">
          {WEEKDAYS.map((day) => {
            const active = weekdays.includes(day.value);
            return (
              <button
                key={day.value}
                type="button"
                aria-pressed={active}
                aria-label={day.long}
                onClick={() => toggleDay(day.value)}
                className={cn(
                  "h-10 min-w-0 flex-1 rounded-full border text-[13px] font-bold transition-colors",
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

      <button
        type="button"
        aria-expanded={showMore}
        aria-controls={detailsId}
        onClick={() => setShowMore((v) => !v)}
        className="flex w-max items-center gap-1.5 rounded-md text-sm font-bold text-muted-foreground hover:text-foreground"
      >
        <ChevronDown aria-hidden className={cn("size-4 transition-transform", showMore && "rotate-180")} />
        Day label and notes
      </button>
      <div id={detailsId} hidden={!showMore} className="grid gap-3.5">
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-day-label`}>
            Day label <span className="font-medium text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id={`${id}-day-label`}
            value={dayLabel}
            onChange={(e) => setDayLabel(e.target.value)}
            placeholder="e.g. Day 1"
            maxLength={50}
            autoComplete="off"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-notes`}>
            Notes <span className="font-medium text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id={`${id}-notes`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What this workout is for"
            maxLength={500}
            rows={3}
          />
        </div>
      </div>

      <Button type="submit" disabled={loading} className="h-[50px] w-full">
        {loading && <Loader2 className="animate-spin" />}
        {loading ? "Creating..." : "Create and add exercises"}
      </Button>

      <Link
        href="/workouts/templates"
        onClick={onNavigate}
        className="flex items-center justify-center gap-1.5 rounded-md py-1 text-sm font-bold text-primary hover:underline hover:underline-offset-4"
      >
        <ClipboardList aria-hidden className="size-4" />
        Or add a ready-made plan
      </Link>
    </form>
  );
}
