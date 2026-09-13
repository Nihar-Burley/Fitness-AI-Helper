import type { Equipment } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buildExerciseWhere, type ExerciseFilters } from "./search";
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
  quickCue: true,
} as const;

export async function getExercises(filters: ExerciseFilters, ownedEquipment?: Equipment[]) {
  const where = buildExerciseWhere(filters, ownedEquipment);

  const [items, total] = await Promise.all([
    prisma.exercise.findMany({
      where,
      select: CARD_SELECT,
      orderBy: { name: "asc" },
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
