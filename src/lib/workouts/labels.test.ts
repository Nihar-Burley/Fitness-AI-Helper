import { describe, it, expect } from "vitest";
import { builderSummary, restLabel, targetLabel } from "./labels";

describe("builder labels", () => {
  it("sums exercises, sets and minutes", () => {
    expect(builderSummary([])).toBe("No exercises yet");
    expect(builderSummary([{ targetSets: 1, restSeconds: 0 }])).toBe("1 exercise · 1 set · about 5 min");
    const test = [3, 3, 3, 3, 3].map((sets, i) => ({ targetSets: sets, restSeconds: [90, 45, 90, 45, 90][i] }));
    expect(builderSummary(test)).toBe("5 exercises · 15 sets · about 22 min");
  });

  it("words the target by how the exercise is measured", () => {
    const base = { targetRepMin: 8, targetRepMax: 12, targetWeight: null };
    expect(targetLabel({ ...base, trackingType: "WEIGHT_REPS" })).toBe("8–12 reps");
    expect(targetLabel({ ...base, targetWeight: 60, trackingType: "WEIGHT_REPS" })).toBe("8–12 reps · 60 kg");
    expect(targetLabel({ targetRepMin: 30, targetRepMax: 45, targetWeight: null, trackingType: "DURATION" })).toBe("30–45 sec");
    expect(targetLabel({ targetRepMin: 20, targetRepMax: 20, targetWeight: null, trackingType: "TIME_DISTANCE" })).toBe("20 min");
  });

  it("describes rest in seconds or whole minutes", () => {
    expect(restLabel(90)).toBe("Rest 90 s between sets");
    expect(restLabel(120)).toBe("Rest 2 min between sets");
    expect(restLabel(0)).toBe("No rest between sets");
  });
});
