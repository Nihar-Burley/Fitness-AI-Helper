import { describe, it, expect } from "vitest";
import { estimateWorkoutMinutes } from "./estimate";

describe("estimateWorkoutMinutes", () => {
  it("returns a higher estimate for more sets and longer rest", () => {
    const short = estimateWorkoutMinutes([{ targetSets: 3, restSeconds: 60 }]);
    const long = estimateWorkoutMinutes([{ targetSets: 5, restSeconds: 180 }]);
    expect(long).toBeGreaterThan(short);
  });

  it("never returns less than the 5-minute floor", () => {
    expect(estimateWorkoutMinutes([])).toBeGreaterThanOrEqual(5);
  });
});
