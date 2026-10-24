// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { addDays, startOfWeek } from "date-fns";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));

import { auth } from "@/lib/auth";
import { getHomeDashboard } from "@/lib/home/dashboard";
import { GET as quickStart } from "@/app/api/quick-start/route";

const mockedAuth = vi.mocked(auth);

// A fixed Wednesday, so "today", "next up" and the week grid are deterministic.
const NOW = new Date(2026, 8, 23, 18, 0, 0);
const WEDNESDAY = 3;
const FRIDAY = 5;

let userId: string;
let otherUserId: string;
let benchId: string;

beforeAll(async () => {
  const [user, other] = await Promise.all([
    prisma.user.create({ data: { email: `test-home-${Date.now()}@example.com`, name: "Priya Sharma" } }),
    prisma.user.create({ data: { email: `test-home-other-${Date.now()}@example.com`, name: "Someone Else" } }),
  ]);
  userId = user.id;
  otherUserId = other.id;
  benchId = (await prisma.exercise.findUniqueOrThrow({ where: { slug: "barbell-bench-press" } })).id;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: [userId, otherUserId] } } }).catch(() => {});
});

describe("home dashboard", () => {
  it("returns empty, honest numbers for a brand-new user", async () => {
    const data = await getHomeDashboard(userId, NOW);
    expect(data.firstName).toBe("Priya");
    expect(data.featured).toBeNull();
    expect(data.activeSession).toBeNull();
    expect(data.recentExercises).toEqual([]);
    expect(data.snapshot.workoutsLast30Days).toBe(0);
    expect(data.snapshot.volumeLast30Days).toBe(0);
    expect(data.week).toHaveLength(7);
    expect(data.week[0].date).toEqual(startOfWeek(NOW, { weekStartsOn: 1 }));
    expect(data.week.filter((d) => d.isToday)).toHaveLength(1);
    // Muscle shortcuts use live catalog counts.
    expect(data.muscles.map((m) => m.label)).toEqual(["Chest", "Back", "Legs", "Shoulders", "Arms", "Abs"]);
    expect(data.muscles.find((m) => m.label === "Chest")!.count).toBeGreaterThan(0);
  });

  it("features the next scheduled workout, then today's once it is scheduled today", async () => {
    const friday = await prisma.workout.create({
      data: {
        userId,
        name: "Friday Push",
        scheduledWeekdays: [FRIDAY],
        exercises: { create: [{ exerciseId: benchId, orderIndex: 0, targetSets: 4, targetRepMin: 8, targetRepMax: 10, restSeconds: 90 }] },
      },
    });

    let data = await getHomeDashboard(userId, NOW);
    expect(data.featured?.id).toBe(friday.id);
    expect(data.featured?.reason).toBe("next");
    expect(data.featured?.nextDate?.getDay()).toBe(FRIDAY);
    expect(data.featured?.setCount).toBe(4);
    expect(data.featured?.exercises[0].target).toBe("4 × 8-10");
    expect(data.plannedThisWeek).toBe(1);

    const today = await prisma.workout.create({ data: { userId, name: "Midweek Legs", scheduledWeekdays: [WEDNESDAY] } });
    data = await getHomeDashboard(userId, NOW);
    expect(data.featured?.id).toBe(today.id);
    expect(data.featured?.reason).toBe("today");
    expect(data.featured?.exerciseCount).toBe(0);
  });

  it("counts a completed session in the week, snapshot and recent exercises", async () => {
    const workout = await prisma.workout.findFirstOrThrow({ where: { userId, name: "Friday Push" } });
    const tuesday = addDays(startOfWeek(NOW, { weekStartsOn: 1 }), 1);
    await prisma.workoutSession.create({
      data: {
        userId,
        workoutId: workout.id,
        workoutName: workout.name,
        status: "COMPLETED",
        startedAt: tuesday,
        completedAt: addDays(tuesday, 0),
        exercises: {
          create: [
            {
              exerciseId: benchId,
              exerciseName: "Barbell Bench Press",
              orderIndex: 0,
              targetSets: 2,
              targetRepMin: 8,
              targetRepMax: 10,
              restSeconds: 90,
              setLogs: { create: [{ setNumber: 1, weight: 60, reps: 10 }, { setNumber: 2, weight: 60, reps: 8 }] },
            },
          ],
        },
      },
    });

    const data = await getHomeDashboard(userId, NOW);
    expect(data.week[1].completed).toBe(1);
    expect(data.doneThisWeek).toBe(1);
    expect(data.snapshot.workoutsLast30Days).toBe(1);
    expect(data.snapshot.volumeLast30Days).toBe(60 * 10 + 60 * 8);
    expect(data.snapshot.weeklyVolume.at(-1)).toMatchObject({ isCurrent: true, volume: 1080 });
    expect(data.recentExercises.map((e) => e.slug)).toEqual(["barbell-bench-press"]);
  });

  it("never shows another user's workouts", async () => {
    await prisma.workout.create({ data: { userId: otherUserId, name: "Not yours", scheduledWeekdays: [WEDNESDAY] } });
    const data = await getHomeDashboard(userId, NOW);
    expect(data.featured?.name).not.toBe("Not yours");
  });
});

describe("GET /api/quick-start", () => {
  it("requires sign-in", async () => {
    mockedAuth.mockResolvedValueOnce(null as never);
    const res = await quickStart();
    expect(res.status).toBe(401);
  });

  it("lists only the signed-in user's workouts, with an unfinished session to resume", async () => {
    mockedAuth.mockResolvedValue({ user: { id: userId, isAdmin: false } } as never);
    const workout = await prisma.workout.findFirstOrThrow({ where: { userId, name: "Friday Push" } });
    const active = await prisma.workoutSession.create({
      data: { userId, workoutId: workout.id, workoutName: workout.name, status: "IN_PROGRESS" },
    });

    const res = await quickStart();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.activeSession).toMatchObject({ id: active.id, workoutName: "Friday Push", setCount: 0 });
    const names = body.workouts.map((w: { name: string }) => w.name);
    expect(names).toEqual(expect.arrayContaining(["Friday Push", "Midweek Legs"]));
    expect(names).not.toContain("Not yours");
  });
});
