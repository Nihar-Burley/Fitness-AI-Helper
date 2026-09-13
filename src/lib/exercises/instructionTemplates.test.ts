import { describe, it, expect } from "vitest";
import type { MovementPattern } from "@prisma/client";
import { generateInstructions } from "./instructionTemplates";

const ALL_PATTERNS: MovementPattern[] = [
  "HORIZONTAL_PUSH", "VERTICAL_PUSH", "HORIZONTAL_PULL", "VERTICAL_PULL",
  "SQUAT", "HIP_HINGE", "CARRY", "ISOLATION", "CORE",
];

describe("generateInstructions", () => {
  it.each(ALL_PATTERNS)("produces complete, non-empty content for %s", (pattern) => {
    const result = generateInstructions(pattern, ["BARBELL"]);
    expect(result.setupSteps.length).toBeGreaterThan(0);
    expect(result.executionSteps.length).toBeGreaterThan(0);
    expect(result.breathing.length).toBeGreaterThan(0);
    expect(result.commonMistakes.length).toBeGreaterThan(0);
    expect(result.safetyNotes.length).toBeGreaterThan(0);
  });

  it("mentions bodyweight-appropriate setup for bodyweight exercises", () => {
    const result = generateInstructions("SQUAT", ["BODYWEIGHT"]);
    expect(result.setupSteps.join(" ").toLowerCase()).not.toContain("secured");
  });
});
