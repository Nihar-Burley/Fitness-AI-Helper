import type { Prisma, MuscleGroup, Equipment, MovementPattern, Difficulty, SplitCategory } from "@prisma/client";
import {
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  MOVEMENT_PATTERN_LABELS,
  DIFFICULTY_LABELS,
  SPLIT_LABELS,
  ALL_EQUIPMENT,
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

  return { OR: [...textMatch, ...facetMatches] };
}

export interface ExerciseFilters {
  q: string;
  muscle: MuscleGroup[];
  equipment: Equipment[];
  split?: SplitCategory;
  pattern: MovementPattern[];
  difficulty: Difficulty[];
  equipmentOwnedOnly: boolean;
  page: number;
  pageSize: number;
}

const MULTI_ENUM_PARAM = (sp: URLSearchParams, key: string) => sp.getAll(key).filter(Boolean);

export function parseExerciseFilters(sp: URLSearchParams): ExerciseFilters {
  const page = Math.max(1, Number(sp.get("page") ?? "1") || 1);
  const pageSize = Math.min(60, Math.max(1, Number(sp.get("pageSize") ?? "24") || 24));

  return {
    q: sp.get("q")?.trim() ?? "",
    muscle: MULTI_ENUM_PARAM(sp, "muscle") as MuscleGroup[],
    equipment: MULTI_ENUM_PARAM(sp, "equipment") as Equipment[],
    split: (sp.get("split") as SplitCategory | null) ?? undefined,
    pattern: MULTI_ENUM_PARAM(sp, "pattern") as MovementPattern[],
    difficulty: MULTI_ENUM_PARAM(sp, "difficulty") as Difficulty[],
    equipmentOwnedOnly: sp.get("owned") === "1",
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
