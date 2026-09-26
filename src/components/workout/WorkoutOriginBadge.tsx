import { LayoutTemplate, PenLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * Tells a workout the user built apart from one applied from a preset program - they can share a
 * name ("Push"), so the origin has to be visible. `origin` is resolved server-side (see
 * workoutOrigin in lib/workouts/templates.ts) so the template catalog stays out of client bundles.
 */
export type WorkoutOrigin = { kind: "custom" } | { kind: "template"; templateName: string };

export function WorkoutOriginBadge({ origin, className }: { origin: WorkoutOrigin; className?: string }) {
  if (origin.kind === "custom") {
    return (
      <Badge variant="default" className={className}>
        <PenLine aria-hidden />
        Custom
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className={cn("max-w-full", className)} title={`From template: ${origin.templateName}`}>
      <LayoutTemplate aria-hidden />
      <span className="truncate">Template · {origin.templateName}</span>
    </Badge>
  );
}
