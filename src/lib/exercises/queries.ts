import type { Equipment, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buildExerciseWhere, rankByRelevance, type ExerciseFilters, type ExerciseSort } from "./search";
import { ALL_MUSCLE_GROUPS, ALL_EQUIPMENT, ALL_SPLITS } from "./taxonomy";

const CARD_SELECT = {
  id: true,
  name: true,
  slug: true,
  primaryMuscle: true,
  secondaryMuscles: true,
  splitCategory: true,
  equipment: true,
  difficulty: true,
  movementPattern: true,
  category: true,
  quickCue: true,
  media: {
    where: { source: "REPDB" },
    select: { url: true },
    take: 1,
  },
} as const;

const SORT_ORDER_BY: Record<ExerciseSort, Prisma.ExerciseOrderByWithRelationInput[]> = {
  "name-asc": [{ name: "asc" }],
  "name-desc": [{ name: "desc" }],
  "difficulty-asc": [{ difficulty: "asc" }, { name: "asc" }],
  "difficulty-desc": [{ difficulty: "desc" }, { name: "asc" }],
};

export async function getExercises(filters: ExerciseFilters, ownedEquipment?: Equipment[]) {
  const where = buildExerciseWhere(filters, ownedEquipment);

  if (filters.relevance && filters.q) {
    // Relevance can't be expressed as a Prisma orderBy, so rank the (catalog-sized) hit list by
    // name in memory, then load full cards for just the requested page.
    const hits = await prisma.exercise.findMany({ where, select: { id: true, name: true } });
    const start = (filters.page - 1) * filters.pageSize;
    const pageIds = rankByRelevance(hits, filters.q)
      .slice(start, start + filters.pageSize)
      .map((hit) => hit.id);
    const cards = await prisma.exercise.findMany({ where: { id: { in: pageIds } }, select: CARD_SELECT });
    const byId = new Map(cards.map((card) => [card.id, card]));
    const items = pageIds.flatMap((id) => byId.get(id) ?? []);
    return { items, total: hits.length, page: filters.page, pageSize: filters.pageSize };
  }

  const [items, total] = await Promise.all([
    prisma.exercise.findMany({
      where,
      select: CARD_SELECT,
      orderBy: SORT_ORDER_BY[filters.sort],
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.exercise.count({ where }),
  ]);

  return { items, total, page: filters.page, pageSize: filters.pageSize };
}

export async function getExerciseBySlug(slug: string) {
  return prisma.exercise.findFirst({
    where: { slug, status: { in: ["PUBLISHED", "DRAFT"] } },
    include: {
      media: { orderBy: { orderIndex: "asc" } },
      substitutesFrom: {
        include: { toExercise: { select: CARD_SELECT } },
      },
    },
  });
}

export interface LandingStats {
  exerciseCount: number;
  muscleGroupCount: number;
  equipmentTypeCount: number;
  splitCategoryCount: number;
}

/** Real, live catalog numbers for the marketing landing page - never hardcoded. */
export async function getLandingStats(): Promise<LandingStats> {
  const exerciseCount = await prisma.exercise.count({ where: { status: "PUBLISHED" } });
  return {
    exerciseCount,
    muscleGroupCount: ALL_MUSCLE_GROUPS.length,
    equipmentTypeCount: ALL_EQUIPMENT.length,
    splitCategoryCount: ALL_SPLITS.length,
  };
}

export async function getAlgorithmicSubstitutes(exerciseId: string, limit = 3) {
  const exercise = await prisma.exercise.findUnique({
    where: { id: exerciseId },
    select: { primaryMuscle: true, movementPattern: true, equipment: true },
  });
  if (!exercise) return [];

  return prisma.exercise.findMany({
    where: {
      id: { not: exerciseId },
      status: "PUBLISHED",
      OR: [
        { primaryMuscle: exercise.primaryMuscle, movementPattern: exercise.movementPattern },
        { primaryMuscle: exercise.primaryMuscle, NOT: { equipment: { hasSome: exercise.equipment } } },
      ],
    },
    select: CARD_SELECT,
    take: limit,
  });
}
