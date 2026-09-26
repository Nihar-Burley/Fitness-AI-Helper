import type {
  Prisma,
  MuscleGroup,
  Equipment,
  MovementPattern,
  Difficulty,
  SplitCategory,
  ExerciseCategory,
} from "@prisma/client";
import {
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  MOVEMENT_PATTERN_LABELS,
  DIFFICULTY_LABELS,
  SPLIT_LABELS,
  ALL_EQUIPMENT,
  ALL_CATEGORIES,
} from "./taxonomy";

/** Common gym shorthand that doesn't literally appear in our enum labels. */
const MUSCLE_SYNONYMS: Record<string, MuscleGroup[]> = {
  shoulder: ["FRONT_DELTS", "SIDE_DELTS", "REAR_DELTS"],
  shoulders: ["FRONT_DELTS", "SIDE_DELTS", "REAR_DELTS"],
  delt: ["FRONT_DELTS", "SIDE_DELTS", "REAR_DELTS"],
  delts: ["FRONT_DELTS", "SIDE_DELTS", "REAR_DELTS"],
  leg: ["QUADS", "HAMSTRINGS", "GLUTES", "CALVES"],
  legs: ["QUADS", "HAMSTRINGS", "GLUTES", "CALVES"],
  arm: ["BICEPS", "TRICEPS", "FOREARMS"],
  arms: ["BICEPS", "TRICEPS", "FOREARMS"],
  ham: ["HAMSTRINGS"],
  hams: ["HAMSTRINGS"],
  quad: ["QUADS"],
  glute: ["GLUTES"],
  calf: ["CALVES"],
  ab: ["ABS_CORE"],
  abs: ["ABS_CORE"],
  core: ["ABS_CORE"],
  trap: ["TRAPS"],
  bicep: ["BICEPS"],
  tricep: ["TRICEPS"],
  lat: ["LATS"],
  lats: ["LATS"],
};

/** Words people search with that mean a catalog section rather than a muscle or piece of kit. */
const CATEGORY_SYNONYMS: Record<string, ExerciseCategory> = {
  stretch: "MOBILITY",
  stretches: "MOBILITY",
  stretching: "MOBILITY",
  mobility: "MOBILITY",
  flexibility: "MOBILITY",
  cardio: "CARDIO",
  conditioning: "CARDIO",
  aerobic: "CARDIO",
};

function labelToKey(label: string) {
  return label.toLowerCase();
}

const MUSCLE_BY_LABEL = new Map(Object.entries(MUSCLE_LABELS).map(([k, v]) => [labelToKey(v), k as MuscleGroup]));
const EQUIPMENT_BY_LABEL = new Map(
  Object.entries(EQUIPMENT_LABELS).map(([k, v]) => [labelToKey(v), k as Equipment])
);
const PATTERN_BY_LABEL = new Map(
  Object.entries(MOVEMENT_PATTERN_LABELS).map(([k, v]) => [labelToKey(v), k as MovementPattern])
);
const DIFFICULTY_BY_LABEL = new Map(
  Object.entries(DIFFICULTY_LABELS).map(([k, v]) => [labelToKey(v), k as Difficulty])
);
const SPLIT_BY_LABEL = new Map(Object.entries(SPLIT_LABELS).map(([k, v]) => [labelToKey(v), k as SplitCategory]));

function tokenToCondition(token: string): Prisma.ExerciseWhereInput {
  const lower = token.toLowerCase();
  const textMatch: Prisma.ExerciseWhereInput[] = [
    { name: { contains: token, mode: "insensitive" } },
    { description: { contains: token, mode: "insensitive" } },
    { quickCue: { contains: token, mode: "insensitive" } },
    { bestFor: { contains: token, mode: "insensitive" } },
  ];

  const muscles = new Set<MuscleGroup>(MUSCLE_SYNONYMS[lower] ?? []);
  for (const [label, muscle] of MUSCLE_BY_LABEL) {
    if (label.includes(lower) || lower.includes(label)) muscles.add(muscle);
  }

  const facetMatches: Prisma.ExerciseWhereInput[] = [];
  if (muscles.size > 0) {
    facetMatches.push({ primaryMuscle: { in: Array.from(muscles) } });
    facetMatches.push({ secondaryMuscles: { hasSome: Array.from(muscles) } });
  }

  const equipment = EQUIPMENT_BY_LABEL.get(lower);
  if (equipment) facetMatches.push({ equipment: { has: equipment } });

  const pattern = PATTERN_BY_LABEL.get(lower);
  if (pattern) facetMatches.push({ movementPattern: pattern });

  const difficulty = DIFFICULTY_BY_LABEL.get(lower);
  if (difficulty) facetMatches.push({ difficulty });

  const split = SPLIT_BY_LABEL.get(lower);
  if (split) facetMatches.push({ splitCategory: split });

  const category = CATEGORY_SYNONYMS[lower];
  if (category) facetMatches.push({ category });

  return { OR: [...textMatch, ...facetMatches] };
}

export const SORT_OPTIONS = ["name-asc", "name-desc", "difficulty-asc", "difficulty-desc"] as const;
export type ExerciseSort = (typeof SORT_OPTIONS)[number];

export interface ExerciseFilters {
  q: string;
  muscle: MuscleGroup[];
  equipment: Equipment[];
  split?: SplitCategory;
  /** Catalog section - Strength, Mobility & Stretching, or Cardio. Unset means all. */
  category?: ExerciseCategory;
  pattern: MovementPattern[];
  difficulty: Difficulty[];
  equipmentOwnedOnly: boolean;
  sort: ExerciseSort;
  /**
   * Rank a text search by how well the name matches instead of alphabetically - set when the
   * user searched without explicitly choosing a sort, so "Kettlebell Swing" beats
   * "Double Kettlebell Swing Snatch".
   */
  relevance?: boolean;
  page: number;
  pageSize: number;
}

function normalizeForMatch(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Orders search hits by name relevance: exact name, then names starting with the query, then
 * names containing it at a word boundary, then names containing every query word, then hits that
 * only matched on description/muscle/equipment. Ties go to the shorter (more specific) name.
 */
export function rankByRelevance<T extends { name: string }>(items: readonly T[], query: string): T[] {
  const q = normalizeForMatch(query);
  const words = q.split(" ").filter(Boolean);
  const tier = (name: string) => {
    const n = normalizeForMatch(name);
    if (n === q) return 0;
    if (n.startsWith(q)) return 1;
    if (` ${n}`.includes(` ${q}`)) return 2;
    if (words.every((word) => n.includes(word))) return 3;
    return 4;
  };
  return items
    .map((item) => ({ item, tier: tier(item.name) }))
    .sort((a, b) => a.tier - b.tier || a.item.name.length - b.item.name.length || a.item.name.localeCompare(b.item.name))
    .map(({ item }) => item);
}

const MULTI_ENUM_PARAM = (sp: URLSearchParams, key: string) => sp.getAll(key).filter(Boolean);

export function parseExerciseFilters(sp: URLSearchParams): ExerciseFilters {
  const page = Math.max(1, Number(sp.get("page") ?? "1") || 1);
  const pageSize = Math.min(60, Math.max(1, Number(sp.get("pageSize") ?? "24") || 24));
  const rawSort = sp.get("sort");
  const sort = (SORT_OPTIONS as readonly string[]).includes(rawSort ?? "")
    ? (rawSort as ExerciseSort)
    : "name-asc";

  const q = sp.get("q")?.trim() ?? "";

  return {
    q,
    relevance: q.length > 0 && !rawSort,
    muscle: MULTI_ENUM_PARAM(sp, "muscle") as MuscleGroup[],
    equipment: MULTI_ENUM_PARAM(sp, "equipment") as Equipment[],
    split: (sp.get("split") as SplitCategory | null) ?? undefined,
    category: (ALL_CATEGORIES as string[]).includes(sp.get("category") ?? "")
      ? (sp.get("category") as ExerciseCategory)
      : undefined,
    pattern: MULTI_ENUM_PARAM(sp, "pattern") as MovementPattern[],
    difficulty: MULTI_ENUM_PARAM(sp, "difficulty") as Difficulty[],
    equipmentOwnedOnly: sp.get("owned") === "1",
    sort,
    page,
    pageSize,
  };
}

export function buildExerciseWhere(
  filters: ExerciseFilters,
  ownedEquipment?: Equipment[]
): Prisma.ExerciseWhereInput {
  const where: Prisma.ExerciseWhereInput = { status: "PUBLISHED" };
  const and: Prisma.ExerciseWhereInput[] = [];

  if (filters.q) {
    const tokens = filters.q.split(/\s+/).filter(Boolean).slice(0, 6);
    for (const token of tokens) {
      and.push(tokenToCondition(token));
    }
  }

  if (filters.muscle.length > 0) {
    and.push({
      OR: [
        { primaryMuscle: { in: filters.muscle } },
        { secondaryMuscles: { hasSome: filters.muscle } },
      ],
    });
  }

  if (filters.equipment.length > 0) {
    and.push({ equipment: { hasSome: filters.equipment } });
  }

  if (filters.split) {
    and.push({ splitCategory: filters.split });
  }

  if (filters.category) {
    and.push({ category: filters.category });
  }

  if (filters.pattern.length > 0) {
    and.push({ movementPattern: { in: filters.pattern } });
  }

  if (filters.difficulty.length > 0) {
    and.push({ difficulty: { in: filters.difficulty } });
  }

  if (filters.equipmentOwnedOnly && ownedEquipment) {
    // An exercise is "usable" if every piece of equipment it needs is owned - i.e. it uses
    // none of the equipment the user does NOT own (Prisma has no native subset-of operator).
    const notOwned = ALL_EQUIPMENT.filter((e) => !ownedEquipment.includes(e));
    if (notOwned.length > 0) {
      and.push({ NOT: { equipment: { hasSome: notOwned } } });
    }
  }

  if (and.length > 0) where.AND = and;

  return where;
}
