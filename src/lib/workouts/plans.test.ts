import { describe, it, expect } from "vitest";
import { getPlanSummaries } from "./plans";
import { WORKOUT_TEMPLATES } from "./templates";

describe("getPlanSummaries", () => {
  const plans = getPlanSummaries();

  it("lists every preset plan, fewest days first", () => {
    expect(plans).toHaveLength(WORKOUT_TEMPLATES.length);
    const days = plans.map((p) => p.daysPerWeek);
    expect(days).toEqual([...days].sort((a, b) => a - b));
  });

  it("describes each day from the template itself", () => {
    for (const plan of plans) {
      const template = WORKOUT_TEMPLATES.find((t) => t.id === plan.id)!;
      expect(plan.daysPerWeek).toBe(template.workouts.length);
      expect(plan.days.map((d) => d.name)).toEqual(template.workouts.map((w) => w.name));
      expect(plan.days.map((d) => d.exerciseCount)).toEqual(template.workouts.map((w) => w.exercises.length));
      expect(plan.days.map((d) => d.label)).toEqual(template.workouts.map((w, i) => w.dayLabel ?? `Day ${i + 1}`));
    }
  });

  it("gives one length as 'about N min' and different day lengths as a range", () => {
    expect(plans.find((p) => p.id === "beginner-full-body")!.minutesLabel).toBe("about 29 min");
    expect(plans.find((p) => p.id === "3-day-full-body")!.minutesLabel).toBe("30–31 min");
  });
});
