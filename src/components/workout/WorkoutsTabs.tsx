import Link from "next/link";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "workouts", href: "/workouts", label: "Your workouts" },
  { key: "plans", href: "/workouts/templates", label: "Plans" },
] as const;

/** "Your workouts / Plans" switch: two pages shown as one place, styled like SegmentedControl. */
export function WorkoutsTabs({ active, className }: { active: "workouts" | "plans"; className?: string }) {
  return (
    <nav aria-label="Workouts sections" className={cn("flex gap-1 rounded-lg bg-muted p-1", className)}>
      {TABS.map((tab) => {
        const current = tab.key === active;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "inline-flex min-h-10 flex-1 items-center justify-center rounded-md px-3 text-sm font-bold transition-colors",
              current ? "bg-card text-foreground shadow-card" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
