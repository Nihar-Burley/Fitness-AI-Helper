import { describe, it, expect } from "vitest";
import { computeProgressionSuggestion } from "./progressionSuggestion";

describe("computeProgressionSuggestion", () => {
  it("returns null when there is no history", () => {
    expect(computeProgressionSuggestion([], 8, 10)).toBeNull();
  });

  it("suggests a rep increase within the target range", () => {
    const result = computeProgressionSuggestion([{ weight: 75, reps: 9 }], 8, 10);
    expect(result).not.toBeNull();
    expect(result!.suggestedWeight).toBe(75);
    expect(result!.suggestedReps).toBe(10);
  });

  it("suggests a weight increase once every set hits the top of the rep range", () => {
    const result = computeProgressionSuggestion(
      [
        { weight: 75, reps: 10 },
        { weight: 75, reps: 10 },
        { weight: 75, reps: 10 },
      ],
      8,
      10,
      2.5
    );
    expect(result).not.toBeNull();
    expect(result!.suggestedWeight).toBe(77.5);
    expect(result!.suggestedReps).toBe(8);
  });

  it("does not suggest a weight increase if any set fell short of the top of the range", () => {
    const result = computeProgressionSuggestion(
      [
        { weight: 75, reps: 10 },
        { weight: 75, reps: 8 },
      ],
      8,
      10
    );
    expect(result).not.toBeNull();
    expect(result!.suggestedWeight).toBe(75);
    expect(result!.suggestedReps).toBe(9);
  });

  it("never fabricates a basis beyond the sets actually passed in", () => {
    const sets = [{ weight: 60, reps: 8 }];
    const result = computeProgressionSuggestion(sets, 8, 12);
    expect(result!.basis).toEqual(sets[0]);
  });
});
