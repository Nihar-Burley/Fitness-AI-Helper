// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));

import { auth } from "@/lib/auth";
import { POST as createWorkout } from "@/app/api/workouts/route";
import { POST as addExercise } from "@/app/api/workouts/[id]/exercises/route";
import { PATCH as updateExercise, DELETE as removeExercise } from "@/app/api/workouts/[id]/exercises/[weId]/route";
import { POST as reorderExercises } from "@/app/api/workouts/[id]/exercises/reorder/route";

const mockedAuth = vi.mocked(auth);

let userId: string;
let benchPressId: string;
let squatId: string;

function jsonRequest(body: unknown) {
  return new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { email: `test-workout-crud-${Date.now()}@example.com`, name: "Test User" },
  });
  userId = user.id;
  mockedAuth.mockResolvedValue({ user: { id: userId, isAdmin: false } } as never);

  const bench = await prisma.exercise.findUniqueOrThrow({ where: { slug: "barbell-bench-press" } });
  const squat = await prisma.exercise.findUniqueOrThrow({ where: { slug: "barbell-back-squat" } });
  benchPressId = bench.id;
  squatId = squat.id;
});

afterAll(async () => {
  await prisma.user.delete({ where: { id: userId } }).catch(() => {});
});

describe("workout CRUD + dynamic editing", () => {
  it("creates a workout, adds/removes/reorders exercises without touching the global exercise library", async () => {
    const createRes = await createWorkout(jsonRequest({ name: "Integration Test Push Day" }));
    expect(createRes.status).toBe(201);
    const { workout } = await createRes.json();

    const add1 = await addExercise(jsonRequest({ exerciseId: benchPressId }), {
      params: Promise.resolve({ id: workout.id }),
    });
    expect(add1.status).toBe(201);
    const { workoutExercise: we1 } = await add1.json();

    const add2 = await addExercise(jsonRequest({ exerciseId: squatId }), {
      params: Promise.resolve({ id: workout.id }),
    });
    const { workoutExercise: we2 } = await add2.json();

    let exercises = await prisma.workoutExercise.findMany({ where: { workoutId: workout.id }, orderBy: { orderIndex: "asc" } });
    expect(exercises.map((e) => e.exerciseId)).toEqual([benchPressId, squatId]);

    // Reorder: squat first, then bench.
    const reorderRes = await reorderExercises(jsonRequest({ orderedIds: [we2.id, we1.id] }), {
      params: Promise.resolve({ id: workout.id }),
    });
    expect(reorderRes.status).toBe(200);
    exercises = await prisma.workoutExercise.findMany({ where: { workoutId: workout.id }, orderBy: { orderIndex: "asc" } });
    expect(exercises.map((e) => e.exerciseId)).toEqual([squatId, benchPressId]);

    // Edit prescription.
    const updateRes = await updateExercise(jsonRequest({ targetSets: 5 }), {
      params: Promise.resolve({ id: workout.id, weId: we1.id }),
    });
    expect(updateRes.status).toBe(200);
    const updated = await prisma.workoutExercise.findUniqueOrThrow({ where: { id: we1.id } });
    expect(updated.targetSets).toBe(5);

    // Remove an exercise from the workout - must NOT touch the global Exercise row.
    const removeRes = await removeExercise(jsonRequest({}), {
      params: Promise.resolve({ id: workout.id, weId: we1.id }),
    });
    expect(removeRes.status).toBe(200);

    const remaining = await prisma.workoutExercise.findMany({ where: { workoutId: workout.id } });
    expect(remaining).toHaveLength(1);

    const globalExercise = await prisma.exercise.findUnique({ where: { id: benchPressId } });
    expect(globalExercise).not.toBeNull();
    expect(globalExercise?.status).toBe("PUBLISHED");

    await prisma.workout.delete({ where: { id: workout.id } });
  });

  it("rejects a request with no authenticated user", async () => {
    mockedAuth.mockResolvedValueOnce(null as never);
    const res = await createWorkout(jsonRequest({ name: "Should fail" }));
    expect(res.status).toBe(401);
  });
});
