// @vitest-environment node
import { describe, it, expect } from "vitest";
import { prisma } from "@/lib/prisma";
import { getLandingData } from "@/lib/home/landing";
import { WORKOUT_TEMPLATES } from "@/lib/workouts/templates";

describe("landing page data", () => {
  it("uses live catalog counts, never hardcoded ones", async () => {
    const [published, withPictures] = await Promise.all([
      prisma.exercise.count({ where: { status: "PUBLISHED" } }),
      prisma.exercise.count({ where: { status: "PUBLISHED", media: { some: { source: "REPDB" } } } }),
    ]);
    const data = await getLandingData();
    expect(data.exerciseCount).toBe(published);
    expect(data.withPicturesCount).toBe(withPictures);
    expect(data.muscles.map((m) => m.label)).toEqual(["Chest", "Back", "Legs", "Shoulders", "Arms", "Abs"]);
  });

  it("features a published exercise with a picture, its tip and a common mistake", async () => {
    const { featured } = await getLandingData();
    expect(featured).not.toBeNull();
    expect(featured!.peakUrl).toMatch(/^\/exercise-media\//);
    expect(featured!.quickCue.length).toBeGreaterThan(0);
    expect(featured!.muscles.length).toBeGreaterThan(0);
    const row = await prisma.exercise.findUniqueOrThrow({ where: { slug: featured!.slug }, select: { status: true } });
    expect(row.status).toBe("PUBLISHED");
  });

  it("lists every preset plan, fewest days first, with a days-per-week count that matches the plan", async () => {
    const { plans, preview } = await getLandingData();
    expect(plans).toHaveLength(WORKOUT_TEMPLATES.length);
    expect(plans.map((p) => p.daysPerWeek)).toEqual([...plans.map((p) => p.daysPerWeek)].sort((a, b) => a - b));
    for (const plan of plans) {
      const template = WORKOUT_TEMPLATES.find((t) => t.id === plan.id)!;
      expect(plan.daysPerWeek).toBe(template.workouts.length);
      expect(plan.minutes).toBeGreaterThan(0);
    }
    expect(preview?.exerciseCount).toBeGreaterThan(0);
    expect(preview?.imageUrls.length).toBeGreaterThan(0);
  });
});
