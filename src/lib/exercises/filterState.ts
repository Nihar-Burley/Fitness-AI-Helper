import type { Difficulty, Equipment, ExerciseCategory, MovementPattern, MuscleGroup, SplitCategory } from "@prisma/client";
import { ALL_CATEGORIES, ALL_SPLITS } from "./taxonomy";
import { SORT_OPTIONS, type ExerciseSort } from "./search";

/** The catalog filters as the UI holds them. Mirrors the URL, which stays the source of truth. */
export interface FilterState {
  muscle: MuscleGroup[];
  equipment: Equipment[];
  split?: SplitCategory;
  category?: ExerciseCategory;
  pattern: MovementPattern[];
  difficulty: Difficulty[];
  equipmentOwnedOnly: boolean;
}

export type ViewMode = "grid" | "list";

export const EMPTY_FILTER_STATE: FilterState = {
  muscle: [],
  equipment: [],
  split: undefined,
  category: undefined,
  pattern: [],
  difficulty: [],
  equipmentOwnedOnly: false,
};

export function toggleValue<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function stateFromParams(sp: URLSearchParams): FilterState {
  const split = sp.get("split");
  const category = sp.get("category");
  return {
    muscle: sp.getAll("muscle") as MuscleGroup[],
    equipment: sp.getAll("equipment") as Equipment[],
    split: (ALL_SPLITS as string[]).includes(split ?? "") ? (split as SplitCategory) : undefined,
    category: (ALL_CATEGORIES as string[]).includes(category ?? "") ? (category as ExerciseCategory) : undefined,
    pattern: sp.getAll("pattern") as MovementPattern[],
    difficulty: sp.getAll("difficulty") as Difficulty[],
    equipmentOwnedOnly: sp.get("owned") === "1",
  };
}

export function sortFromParams(sp: URLSearchParams): ExerciseSort {
  const raw = sp.get("sort");
  return (SORT_OPTIONS as readonly string[]).includes(raw ?? "") ? (raw as ExerciseSort) : "name-asc";
}

export function viewFromParams(sp: URLSearchParams): ViewMode {
  return sp.get("view") === "list" ? "list" : "grid";
}

/** URL for a filter change. The page number is dropped, so any change starts from the top. */
export function paramsFromState(q: string, state: FilterState, sort: ExerciseSort, view: ViewMode): URLSearchParams {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  state.muscle.forEach((m) => sp.append("muscle", m));
  state.equipment.forEach((e) => sp.append("equipment", e));
  if (state.split) sp.set("split", state.split);
  if (state.category) sp.set("category", state.category);
  state.pattern.forEach((p) => sp.append("pattern", p));
  state.difficulty.forEach((d) => sp.append("difficulty", d));
  if (state.equipmentOwnedOnly) sp.set("owned", "1");
  if (sort !== "name-asc") sp.set("sort", sort);
  if (view !== "grid") sp.set("view", view);
  return sp;
}

/** Number of filters in the Filters sheet, for its badge. Type and search are shown separately. */
export function activeFilterCount(state: FilterState): number {
  return (
    state.muscle.length +
    state.equipment.length +
    state.pattern.length +
    state.difficulty.length +
    (state.split ? 1 : 0) +
    (state.equipmentOwnedOnly ? 1 : 0)
  );
}
