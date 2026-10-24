"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import type { PlanSummary } from "@/lib/workouts/plans";
import { cn } from "@/lib/utils";
import { PlanWeekBar } from "./PlanWeekBar";

function addLabel(days: number) {
  return days === 1 ? "Add this workout" : `Add these ${days} workouts`;
}

function PlanCard({
  plan,
  open,
  onToggle,
  isDesktop,
}: {
  plan: PlanSummary;
  open: boolean;
  onToggle: () => void;
  isDesktop: boolean;
}) {
  const router = useRouter();
  const { status } = useSession();
  const [adding, setAdding] = useState(false);
  const detailsId = `plan-${plan.id}-details`;

  const handleAdd = async () => {
    // Browsing plans needs no account, but adding one creates workouts under a user: send a guest
    // to sign in instead of surfacing the API's 401 as a generic failure.
    if (status !== "authenticated") {
      router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setAdding(true);
    const response = await fetch(`/api/workouts/templates/${plan.id}/apply`, { method: "POST" }).catch(() => null);
    if (response?.ok) {
      toast.success(`Added ${plan.name} to your workouts`);
      router.push("/workouts");
    } else {
      setAdding(false);
      toast.error("Could not add this plan. Check your connection and try again.");
    }
  };

  // Desktop shows every plan open; on phone one plan is open at a time and its name toggles it.
  const expanded = isDesktop || open;
  const meta = `${plan.daysPerWeek} ${plan.daysPerWeek === 1 ? "day" : "days"} a week · ${plan.minutesLabel}`;

  return (
    <article className="grid content-start gap-2.5 rounded-[22px] border bg-card p-4 shadow-card">
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-heading text-[17px] font-semibold leading-snug">
            {isDesktop ? (
              plan.name
            ) : (
              <button
                type="button"
                onClick={onToggle}
                aria-expanded={open}
                aria-controls={detailsId}
                className="text-left after:absolute after:inset-0 after:content-['']"
              >
                {plan.name}
              </button>
            )}
          </h3>
          <p className="text-[13px] tabular-nums text-muted-foreground">{meta}</p>
        </div>
        <PlanWeekBar days={plan.daysPerWeek} className="mt-1.5 w-[78px] shrink-0" />
      </div>

      <div id={detailsId} className={cn("gap-2.5", expanded ? "grid" : "hidden")}>
        <p className="text-[13px] text-muted-foreground">{plan.description}</p>
        <ul className="grid border-t">
            {plan.days.map((day) => (
              <li key={day.label} className="grid grid-cols-[52px_1fr_auto] items-center gap-2 border-b py-2 text-sm">
                <span className="text-xs font-bold tabular-nums text-primary">{day.label}</span>
                <span className="font-semibold">{day.name}</span>
                <span className="text-[12.5px] tabular-nums text-muted-foreground">
                  {day.exerciseCount} {day.exerciseCount === 1 ? "exercise" : "exercises"}
                </span>
              </li>
            ))}
          </ul>
      </div>

      <Button
        size="sm"
        variant={expanded ? "default" : "secondary"}
        className="w-full rounded-xl"
        onClick={() => void handleAdd()}
        disabled={adding}
      >
        {adding ? <Loader2 className="animate-spin" /> : <Plus className="size-4" />}
        {adding ? "Adding..." : addLabel(plan.daysPerWeek)}
      </Button>
    </article>
  );
}

/** Ready-made plans (redesign round 4, design A): days-a-week bar, the days inside, one add button. */
export function PlanList({ plans }: { plans: PlanSummary[] }) {
  const isDesktop = useMediaQuery("(min-width: 640px)");
  const [openId, setOpenId] = useState<string | null>(plans[0]?.id ?? null);

  return (
    <div className="grid items-start gap-3.5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          isDesktop={isDesktop}
          open={openId === plan.id}
          onToggle={() => setOpenId((current) => (current === plan.id ? null : plan.id))}
        />
      ))}
    </div>
  );
}
