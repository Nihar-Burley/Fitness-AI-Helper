import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { allExercises } from "./seed-data";
import { generateInstructions } from "../src/lib/exercises/instructionTemplates";
import { slugify } from "../src/lib/utils/slug";
import { assignTrackingType } from "../src/lib/exercises/trackingType";

const prisma = new PrismaClient();

async function seedExercises() {
  console.log(`Seeding ${allExercises.length} exercises...`);

  const idByName = new Map<string, string>();

  for (const def of allExercises) {
    const slug = slugify(def.name);
    const generated = generateInstructions(def.movementPattern, def.equipment);

    const exercise = await prisma.exercise.upsert({
      where: { slug },
      update: {},
      create: {
        name: def.name,
        slug,
        description: def.description,
        primaryMuscle: def.primaryMuscle,
        secondaryMuscles: def.secondaryMuscles ?? [],
        splitCategory: def.splitCategory,
        category: def.category ?? "STRENGTH",
        movementPattern: def.movementPattern,
        equipment: def.equipment,
        trackingType: assignTrackingType({ slug, equipment: def.equipment, category: def.category }),
        difficulty: def.difficulty,
        quickCue: def.quickCue,
        setupSteps: def.setupSteps ?? generated.setupSteps,
        executionSteps: def.executionSteps ?? generated.executionSteps,
        breathing: def.breathing ?? generated.breathing,
        commonMistakes: def.commonMistakes ?? generated.commonMistakes,
        safetyNotes: def.safetyNotes ?? generated.safetyNotes,
        bestFor: def.bestFor,
        whyUseIt: def.whyUseIt ?? [],
        programmingContext: def.programmingContext,
        status: "PUBLISHED",
      },
    });

    idByName.set(def.name, exercise.id);
  }

  console.log("Wiring curated exercise substitutes...");
  let substituteCount = 0;

  for (const def of allExercises) {
    if (!def.substitutes?.length) continue;

    const fromId = idByName.get(def.name);
    if (!fromId) continue;

    for (const targetName of def.substitutes) {
      const toId = idByName.get(targetName);
      if (!toId || toId === fromId) continue;

      await prisma.exerciseSubstitute.upsert({
        where: { fromExerciseId_toExerciseId: { fromExerciseId: fromId, toExerciseId: toId } },
        update: {},
        create: { fromExerciseId: fromId, toExerciseId: toId, reason: "EQUIPMENT" },
      });
      substituteCount += 1;
    }
  }

  console.log(`Seeded ${idByName.size} exercises and ${substituteCount} substitute links.`);
}

async function seedDevDemoData() {
  if (process.env.NODE_ENV === "production") return;

  const email = "demo@fitnessgymcompanion.dev";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Demo user already exists, skipping demo data seed.");
    return;
  }

  console.log("Seeding local demo user + starter workout (development only)...");

  const passwordHash = await bcrypt.hash("DemoPass123!", 12);
  const user = await prisma.user.create({
    data: {
      name: "Demo Lifter",
      email,
      passwordHash,
      availableEquipment: ["BARBELL", "DUMBBELL", "CABLE", "MACHINE", "BENCH", "BODYWEIGHT"],
      isAdmin: true,
    },
  });

  const pickByName = async (name: string) =>
    prisma.exercise.findUnique({ where: { slug: slugify(name) } });

  const [bench, incline, row, pulldown, ohp, squat] = await Promise.all([
    pickByName("Barbell Bench Press"),
    pickByName("Incline Dumbbell Press"),
    pickByName("Seated Cable Row"),
    pickByName("Lat Pulldown"),
    pickByName("Overhead Barbell Press"),
    pickByName("Barbell Back Squat"),
  ]);

  const workout = await prisma.workout.create({
    data: {
      userId: user.id,
      name: "Push Day",
      description: "Chest, shoulders, and triceps",
      dayLabel: "Day 1",
      exercises: {
        create: [bench, incline, ohp]
          .filter((e): e is NonNullable<typeof e> => Boolean(e))
          .map((exercise, index) => ({
            exerciseId: exercise.id,
            orderIndex: index,
            targetSets: 4,
            targetRepMin: 8,
            targetRepMax: 10,
            restSeconds: 120,
          })),
      },
    },
  });

  await prisma.workout.create({
    data: {
      userId: user.id,
      name: "Pull Day",
      description: "Back and biceps",
      dayLabel: "Day 2",
      exercises: {
        create: [row, pulldown]
          .filter((e): e is NonNullable<typeof e> => Boolean(e))
          .map((exercise, index) => ({
            exerciseId: exercise.id,
            orderIndex: index,
            targetSets: 4,
            targetRepMin: 8,
            targetRepMax: 12,
            restSeconds: 90,
          })),
      },
    },
  });

  if (squat) {
    const session = await prisma.workoutSession.create({
      data: {
        userId: user.id,
        workoutId: workout.id,
        workoutName: workout.name,
        status: "COMPLETED",
        startedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7),
        completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7 + 1000 * 60 * 50),
        durationSeconds: 50 * 60,
        exercises: {
          create: [
            {
              exerciseId: squat.id,
              exerciseName: squat.name,
              orderIndex: 0,
              targetSets: 4,
              targetRepMin: 6,
              targetRepMax: 8,
              restSeconds: 150,
              setLogs: {
                create: [
                  { setNumber: 1, weight: 100, reps: 8, completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7) },
                  { setNumber: 2, weight: 100, reps: 8, completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7) },
                  { setNumber: 3, weight: 102.5, reps: 7, completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7) },
                  { setNumber: 4, weight: 102.5, reps: 6, completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7) },
                ],
              },
            },
          ],
        },
      },
    });

    await prisma.personalRecord.create({
      data: {
        userId: user.id,
        exerciseId: squat.id,
        weight: 102.5,
        reps: 7,
        estimated1RM: 102.5 * (1 + 7 / 30),
        achievedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7),
      },
    });

    console.log(`Seeded demo workout session ${session.id}.`);
  }

  console.log(`Demo login -> email: ${email} / password: DemoPass123!`);
}

async function main() {
  await seedExercises();
  await seedDevDemoData();
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
