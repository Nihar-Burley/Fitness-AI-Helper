import type { Equipment, MovementPattern } from "@prisma/client";
import { MOVEMENT_DIAGRAM, MOVEMENT_PATTERN_DESCRIPTIONS, EQUIPMENT_ICON } from "@/lib/exercises/movementDiagram";
import { MOVEMENT_PATTERN_LABELS } from "@/lib/exercises/taxonomy";
import { Badge } from "@/components/ui/badge";

// Renders bare content (no card/border of its own) so callers can place it inside a shared card
// alongside related content, e.g. paired with the muscle map on the exercise detail page.
export function ExerciseMovementDiagram({
  movementPattern,
  equipment,
}: {
  movementPattern: MovementPattern;
  equipment: Equipment[];
}) {
  const primaryEquipment = equipment[0] ?? "OTHER";
  const EquipmentIcon = EQUIPMENT_ICON[primaryEquipment];
  const { icon: ArrowIcon, verb } = MOVEMENT_DIAGRAM[movementPattern];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <EquipmentIcon className="size-5.5" aria-hidden />
        </span>
        <div className="flex items-center gap-1.5 text-primary">
          <ArrowIcon className="size-4" aria-hidden />
          <span className="text-sm font-semibold">{verb}</span>
        </div>
        <Badge variant="secondary" className="ml-auto shrink-0">
          {MOVEMENT_PATTERN_LABELS[movementPattern]}
        </Badge>
      </div>
      <p className="text-sm leading-relaxed text-foreground/90">{MOVEMENT_PATTERN_DESCRIPTIONS[movementPattern]}</p>
    </div>
  );
}
