import type { Difficulty, Equipment, ExerciseCategory, MovementPattern, MuscleGroup, SplitCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { QUICK_MUSCLE_CATEGORIES } from "./taxonomy";
import { buildExerciseWhere, type ExerciseFilters } from "./search";

/**
 * Live counts shown next to every filter option. Each facet is counted with every *other* active
 * filter applied (standard faceted search), so a number always means "tap this and you get N".
 * The catalog is a few hundred rows, so the counting happens in memory over one small query.
 */

export interface FacetRow {
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: Equipment[];
  splitCategory: SplitCategory;
  category: ExerciseCategory;
  movementPattern: MovementPattern;
  difficulty: Difficulty;
}

type Counts<K extends string> = Partial<Record<K, number>>;

export interface FacetCounts {
  /** Per type, plus "ALL" for the whole section-less total. */
  category: Counts<ExerciseCategory | "ALL">;
  split: Counts<SplitCategory>;
  muscle: Counts<MuscleGroup>;
  /** Keyed by QUICK_MUSCLE_CATEGORIES label (Chest, Back, ...). */
  muscleGroup: Record<string, number>;
  equipment: Counts<Equipment>;
  pattern: Counts<MovementPattern>;
  difficulty: Counts<Difficulty>;
}

type FacetFilters = Pick<ExerciseFilters, "muscle" | "equipment" | "split" | "category" | "pattern" | "difficulty">;
type FacetKey = "muscle" | "equipment" | "split" | "category" | "pattern" | "difficulty";

const worksMuscles = (row: FacetRow, muscles: readonly MuscleGroup[]) =>
  muscles.includes(row.primaryMuscle) || row.secondaryMuscles.some((m) => muscles.includes(m));

/** Same rules as buildExerciseWhere, minus search text and owned equipment (already in the query). */
function passes(row: FacetRow, f: FacetFilters, skip: FacetKey): boolean {
  if (skip !== "muscle" && f.muscle.length > 0 && !worksMuscles(row, f.muscle)) return false;
  if (skip !== "equipment" && f.equipment.length > 0 && !row.equipment.some((e) => f.equipment.includes(e))) return false;
  if (skip !== "split" && f.split && row.splitCategory !== f.split) return false;
  if (skip !== "category" && f.category && row.category !== f.category) return false;
  if (skip !== "pattern" && f.pattern.length > 0 && !f.pattern.includes(row.movementPattern)) return false;
  if (skip !== "difficulty" && f.difficulty.length > 0 && !f.difficulty.includes(row.difficulty)) return false;
  return true;
}

function bump<K extends string>(counts: Counts<K>, key: K) {
  counts[key] = (counts[key] ?? 0) + 1;
}

export function computeFacetCounts(rows: readonly FacetRow[], filters: FacetFilters): FacetCounts {
  const out: FacetCounts = { category: {}, split: {}, muscle: {}, muscleGroup: {}, equipment: {}, pattern: {}, difficulty: {} };
  for (const g of QUICK_MUSCLE_CATEGORIES) out.muscleGroup[g.label] = 0;

  for (const row of rows) {
    if (passes(row, filters, "category")) {
      bump(out.category, row.category);
      bump(out.category, "ALL");
    }
    if (passes(row, filters, "split")) bump(out.split, row.splitCategory);
    if (passes(row, filters, "muscle")) {
      for (const m of new Set([row.primaryMuscle, ...row.secondaryMuscles])) bump(out.muscle, m);
      for (const g of QUICK_MUSCLE_CATEGORIES) if (worksMuscles(row, g.muscles)) out.muscleGroup[g.label] += 1;
    }
    if (passes(row, filters, "equipment")) for (const e of new Set(row.equipment)) bump(out.equipment, e);
    if (passes(row, filters, "pattern")) bump(out.pattern, row.movementPattern);
    if (passes(row, filters, "difficulty")) bump(out.difficulty, row.difficulty);
  }
  return out;
}

export async function getExerciseFacets(filters: ExerciseFilters, ownedEquipment?: Equipment[]): Promise<FacetCounts> {
  // Search text and "only my equipment" narrow every facet, so they go into the query itself.
  const where = buildExerciseWhere(
    { ...filters, muscle: [], equipment: [], split: undefined, category: undefined, pattern: [], difficulty: [] },
    ownedEquipment
  );
  const rows = await prisma.exercise.findMany({
    where,
    select: {
      primaryMuscle: true,
      secondaryMuscles: true,
      equipment: true,
      splitCategory: true,
      category: true,
      movementPattern: true,
      difficulty: true,
    },
  });
  return computeFacetCounts(rows, filters);
}
