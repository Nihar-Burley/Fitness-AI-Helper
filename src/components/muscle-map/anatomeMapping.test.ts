import { describe, it, expect } from "vitest";
import { MuscleGroup } from "@prisma/client";
import { MUSCLE_VIEWS } from "@/lib/exercises/muscleViews";
import { diagramRegions, highlightFor } from "./anatomeMapping";

describe("diagramRegions", () => {
  it("gives every MuscleGroup its own region in each view it is listed for, like the 3D model", () => {
    for (const muscle of Object.values(MuscleGroup)) {
      for (const view of MUSCLE_VIEWS[muscle]) {
        const regions = diagramRegions(view).filter((r) => r.muscle === muscle);
        expect(regions.length, `${muscle} on ${view}`).toBeGreaterThan(0);
        expect(regions.every((r) => r.parts.length > 0), `${muscle} on ${view} has geometry`).toBe(true);
      }
    }
  });

  it("keeps region keys unique within a view", () => {
    for (const view of ["front", "back"] as const) {
      const keys = diagramRegions(view).map((r) => r.key);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it("splits the deltoid and upper-back shapes instead of sharing them between groups", () => {
    const back = diagramRegions("back");
    const lats = back.find((r) => r.muscle === "LATS")!;
    const upper = back.find((r) => r.muscle === "UPPER_BACK")!;
    const latPaths = new Set(lats.parts.map((p) => p.d));
    expect(upper.parts.some((p) => latPaths.has(p.d))).toBe(false);

    const front = diagramRegions("front");
    const frontDelts = front.find((r) => r.muscle === "FRONT_DELTS")!;
    const sideDelts = front.find((r) => r.muscle === "SIDE_DELTS")!;
    expect(frontDelts.parts.every((p) => p.clip)).toBe(true);
    expect(sideDelts.parts.every((p) => p.clip)).toBe(true);
    expect(front.some((r) => r.muscle === "REAR_DELTS")).toBe(false);
    expect(back.some((r) => r.muscle === "FRONT_DELTS")).toBe(false);
  });
});

describe("highlightFor", () => {
  it("colours primary over secondary and ignores unmapped anatomy", () => {
    expect(highlightFor("LATS", "LATS", ["LATS", "BICEPS"])).toBe("primary");
    expect(highlightFor("BICEPS", "LATS", ["BICEPS"])).toBe("secondary");
    expect(highlightFor("UPPER_BACK", "LATS", ["BICEPS"])).toBeNull();
    expect(highlightFor(null, "LATS", [])).toBeNull();
  });
});
