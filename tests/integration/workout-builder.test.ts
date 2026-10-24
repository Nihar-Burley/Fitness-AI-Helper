// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));

import { auth } from "@/lib/auth";
import { PATCH as updateExercise } from "@/app/api/workouts/[id]/exercises/[weId]/route";
import { GET as getBuilder } from "@/app/api/workouts/[id]/builder/route";
import { GET as getAlternativesRoute } from "@/app/api/exercises/alternatives/route";
import { getBuilderData } from "@/lib/workouts/builder";

const mockedAuth = vi.mocked(auth);

let ownerId: string;
let strangerId: string;
let workoutId: string;
let benchWeId: string;
let plankWeId: string;
let bench: { id: string };
let plank: { id: string };
let dumbbellBench: { id: string };

function patchRequest(body: unknown) {
  return new Request("http://localhost/api/test", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeAll(async () => {
  const stamp = Date.now();
  const [owner, stranger] = await Promise.all([
    prisma.user.create({ data: { email: `test-builder-owner-${stamp}@example.com`, name: "Owner" } }),
    prisma.user.create({ data: { email: `test-builder-stranger-${stamp}@example.com`, name: "Stranger" } }),
  ]);
  ownerId = owner.id;
  strangerId = stranger.id;

  [bench, plank, dumbbellBench] = await Promise.all(
    ["barbell-bench-press", "plank", "dumbbell-bench-press"].map((slug) =>
      prisma.exercise.findUniqueOrThrow({ where: { slug }, select: { id: true } })
    )
  );

  const workout = await prisma.workout.create({
    data: {
      userId: ownerId,
      name: "Builder Test",
      scheduledWeekdays: [1],
      exercises: {
        create: [
          { exerciseId: bench.id, orderIndex: 0, targetSets: 4, targetRepMin: 8, targetRepMax: 10, restSeconds: 120, notes: "Pause on chest" },
          { exerciseId: plank.id, orderIndex: 1, targetSets: 3, targetRepMin: 30, targetRepMax: 45, restSeconds: 45 },
        ],
      },
    },
    include: { exercises: { orderBy: { orderIndex: "asc" } } },
  });
  workoutId = workout.id;
  benchWeId = workout.exercises[0].id;
  plankWeId = workout.exercises[1].id;

  // One completed session with a bench set, so "last time" has something to show.
  await prisma.workoutSession.create({
    data: {
      userId: ownerId,
      workoutId,
      workoutName: "Builder Test",
      status: "COMPLETED",
      completedAt: new Date(),
      exercises: {
        create: {
          exerciseId: bench.id,
          exerciseName: "Barbell Bench Press",
          orderIndex: 0,
          targetSets: 4,
          targetRepMin: 8,
          targetRepMax: 10,
          restSeconds: 120,
          setLogs: { create: [{ setNumber: 1, weight: 60, reps: 8 }, { setNumber: 2, weight: 62.5, reps: 8 }] },
        },
      },
    },
  });

  // A later session where the bench was skipped (no sets) must not hide that last real performance.
  await prisma.workoutSession.create({
    data: {
      userId: ownerId,
      workoutId,
      workoutName: "Builder Test",
      status: "COMPLETED",
      completedAt: new Date(Date.now() + 60_000),
      exercises: {
        create: { exerciseId: bench.id, exerciseName: "Barbell Bench Press", orderIndex: 0, targetSets: 4, targetRepMin: 8, targetRepMax: 10, restSeconds: 120 },
      },
    },
  });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: [ownerId, strangerId] } } });
});

describe("workout builder data", () => {
  it("returns the owner's workout with pictures, notes and last time, and nothing to anyone else", async () => {
    const data = await getBuilderData(ownerId, workoutId);
    expect(data).not.toBeNull();
    expect(data!.originLabel).toBe("Your own");
    expect(data!.scheduledWeekdays).toEqual([1]);
    const [benchRow, plankRow] = data!.exercises;
    expect(benchRow.name).toBe("Barbell Bench Press");
    expect(benchRow.notes).toBe("Pause on chest");
    expect(benchRow.lastTime).toMatch(/^62\.5 kg × 8 · /);
    expect(plankRow.lastTime).toBeNull();
    expect(plankRow.trackingType).toBe("DURATION");

    expect(await getBuilderData(strangerId, workoutId)).toBeNull();

    mockedAuth.mockResolvedValue({ user: { id: strangerId, isAdmin: false } } as never);
    const res = await getBuilder(new Request("http://localhost/api/test"), { params: Promise.resolve({ id: workoutId }) });
    expect(res.status).toBe(404);
  });

  it("suggests published alternatives for an exercise", async () => {
    const res = await getAlternativesRoute(new Request(`http://localhost/api/exercises/alternatives?id=${bench.id}`));
    expect(res.status).toBe(200);
    const { alternatives } = await res.json();
    expect(alternatives.length).toBeGreaterThan(0);
    expect(alternatives.length).toBeLessThanOrEqual(3);
    expect(alternatives.every((a: { id: string }) => a.id !== bench.id)).toBe(true);

    const bad = await getAlternativesRoute(new Request("http://localhost/api/exercises/alternatives"));
    expect(bad.status).toBe(400);
  });
});

describe("swapping an exercise", () => {
  it("keeps the numbers and notes when both are measured the same way", async () => {
    mockedAuth.mockResolvedValue({ user: { id: ownerId, isAdmin: false } } as never);
    const res = await updateExercise(patchRequest({ exerciseId: dumbbellBench.id }), {
      params: Promise.resolve({ id: workoutId, weId: benchWeId }),
    });
    expect(res.status).toBe(200);
    const row = await prisma.workoutExercise.findUniqueOrThrow({ where: { id: benchWeId } });
    expect(row.exerciseId).toBe(dumbbellBench.id);
    expect([row.targetSets, row.targetRepMin, row.targetRepMax, row.restSeconds]).toEqual([4, 8, 10, 120]);
    expect(row.notes).toBe("Pause on chest");
  });

  it("starts from the new exercise's defaults when the way it's measured changes", async () => {
    mockedAuth.mockResolvedValue({ user: { id: ownerId, isAdmin: false } } as never);
    const res = await updateExercise(patchRequest({ exerciseId: bench.id }), {
      params: Promise.resolve({ id: workoutId, weId: plankWeId }),
    });
    expect(res.status).toBe(200);
    const row = await prisma.workoutExercise.findUniqueOrThrow({ where: { id: plankWeId } });
    expect(row.exerciseId).toBe(bench.id);
    // Seconds (30–45) would be nonsense as reps; the bench's rep defaults apply instead.
    expect([row.targetRepMin, row.targetRepMax]).toEqual([8, 12]);
    // The plank's history is untouched by the swap.
    expect(await prisma.exercise.findUnique({ where: { id: plank.id } })).not.toBeNull();
  });

  it("saving numbers leaves the notes alone", async () => {
    mockedAuth.mockResolvedValue({ user: { id: ownerId, isAdmin: false } } as never);
    await updateExercise(patchRequest({ targetSets: 5 }), { params: Promise.resolve({ id: workoutId, weId: benchWeId }) });
    const row = await prisma.workoutExercise.findUniqueOrThrow({ where: { id: benchWeId } });
    expect(row.targetSets).toBe(5);
    expect(row.notes).toBe("Pause on chest");
  });
});
