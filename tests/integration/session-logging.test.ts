// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));

import { auth } from "@/lib/auth";
import { POST as startWorkout } from "@/app/api/workouts/[id]/start/route";
import { POST as logSet } from "@/app/api/sessions/[id]/sets/route";
import { POST as completeSession } from "@/app/api/sessions/[id]/complete/route";
import { DELETE as removeWorkoutExercise } from "@/app/api/workouts/[id]/exercises/[weId]/route";

const mockedAuth = vi.mocked(auth);

function jsonRequest(body: unknown) {
  return new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

let userId: string;
let workoutId: string;
let workoutExerciseId: string;
let curlId: string;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { email: `test-session-logging-${Date.now()}@example.com`, name: "Test User" },
  });
  userId = user.id;
  mockedAuth.mockResolvedValue({ user: { id: userId, isAdmin: false } } as never);

  const curl = await prisma.exercise.findUniqueOrThrow({ where: { slug: "barbell-curl" } });
  curlId = curl.id;

  const workout = await prisma.workout.create({
    data: {
      userId,
      name: "Integration Test Arm Day",
      exercises: { create: [{ exerciseId: curlId, orderIndex: 0, targetSets: 2, targetRepMin: 8, targetRepMax: 10, restSeconds: 60 }] },
    },
    include: { exercises: true },
  });
  workoutId = workout.id;
  workoutExerciseId = workout.exercises[0].id;
});

afterAll(async () => {
  await prisma.personalRecord.deleteMany({ where: { userId } });
  await prisma.workoutSession.deleteMany({ where: { userId } });
  await prisma.workout.deleteMany({ where: { userId } });
  await prisma.user.delete({ where: { id: userId } }).catch(() => {});
});

describe("active workout set logging + PR detection + history durability", () => {
  it("logs sets, detects a PR, completes the session, and survives template deletion", async () => {
    const startRes = await startWorkout(jsonRequest({}), { params: Promise.resolve({ id: workoutId }) });
    expect(startRes.status).toBe(201);
    const { session } = await startRes.json();
    const sessionExerciseId = session.exercises[0].id;

    const set1 = await logSet(
      jsonRequest({ sessionExerciseId, setNumber: 1, weight: 40, reps: 8 }),
      { params: Promise.resolve({ id: session.id }) }
    );
    expect(set1.status).toBe(201);
    const set1Body = await set1.json();
    expect(set1Body.isNewPr).toBe(true); // first-ever set for this exercise/user is always a PR

    const set2 = await logSet(
      jsonRequest({ sessionExerciseId, setNumber: 2, weight: 35, reps: 8 }),
      { params: Promise.resolve({ id: session.id }) }
    );
    const set2Body = await set2.json();
    expect(set2Body.isNewPr).toBe(false); // lighter than set 1's estimated 1RM

    const completeRes = await completeSession(jsonRequest({}), { params: Promise.resolve({ id: session.id }) });
    expect(completeRes.status).toBe(200);

    const prCount = await prisma.personalRecord.count({ where: { userId, exerciseId: curlId } });
    expect(prCount).toBe(1);

    // Now remove the exercise from the *template* entirely.
    const removeRes = await removeWorkoutExercise(jsonRequest({}), {
      params: Promise.resolve({ id: workoutId, weId: workoutExerciseId }),
    });
    expect(removeRes.status).toBe(200);

    // History must be untouched: the completed session's sets are still there.
    const persistedSession = await prisma.workoutSession.findUniqueOrThrow({
      where: { id: session.id },
      include: { exercises: { include: { setLogs: true } } },
    });
    expect(persistedSession.status).toBe("COMPLETED");
    expect(persistedSession.exercises[0].setLogs).toHaveLength(2);
    expect(persistedSession.exercises[0].exerciseName).toBe("Barbell Curl");
  });
});
