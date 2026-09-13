import type { MuscleGroup } from "@prisma/client";

export type BodyView = "front" | "back";

/** Which anatomical view(s) a muscle group is visible from, for the muscle map diagram. */
export const MUSCLE_VIEWS: Record<MuscleGroup, BodyView[]> = {
  CHEST: ["front"],
  FRONT_DELTS: ["front"],
  SIDE_DELTS: ["front", "back"],
  BICEPS: ["front"],
  FOREARMS: ["front"],
  ABS_CORE: ["front"],
  QUADS: ["front"],
  LATS: ["back"],
  UPPER_BACK: ["back"],
  TRAPS: ["back"],
  REAR_DELTS: ["back"],
  TRICEPS: ["back"],
  GLUTES: ["back"],
  HAMSTRINGS: ["back"],
  CALVES: ["front", "back"],
};

export function viewsNeeded(muscles: MuscleGroup[]): BodyView[] {
  const set = new Set<BodyView>();
  for (const muscle of muscles) {
    for (const view of MUSCLE_VIEWS[muscle]) set.add(view);
  }
  if (set.size === 0) return ["front"];
  return set.has("front") && set.has("back") ? ["front", "back"] : Array.from(set);
}
