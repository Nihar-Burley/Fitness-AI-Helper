import { describe, it, expect } from "vitest";
import { buildExerciseWhere, parseExerciseFilters, rankByRelevance } from "./search";

function whereToString(where: unknown) {
  return JSON.stringify(where);
}

describe("parseExerciseFilters", () => {
  it("reads multi-value params and defaults page/pageSize", () => {
    const sp = new URLSearchParams();
    sp.append("muscle", "CHEST");
    sp.append("muscle", "TRICEPS");
    sp.set("q", "bench");

    const filters = parseExerciseFilters(sp);
    expect(filters.muscle).toEqual(["CHEST", "TRICEPS"]);
    expect(filters.q).toBe("bench");
    expect(filters.page).toBe(1);
    expect(filters.pageSize).toBe(24);
  });

  it("caps pageSize at 60", () => {
    const sp = new URLSearchParams({ pageSize: "500" });
    expect(parseExerciseFilters(sp).pageSize).toBe(60);
  });
});

describe("buildExerciseWhere", () => {
  it("always scopes to published exercises", () => {
    const where = buildExerciseWhere(parseExerciseFilters(new URLSearchParams()));
    expect(where.status).toBe("PUBLISHED");
  });

  it("expands a muscle synonym like 'shoulder' into the delt muscle groups", () => {
    const filters = parseExerciseFilters(new URLSearchParams({ q: "shoulder" }));
    const where = buildExerciseWhere(filters);
    const serialized = whereToString(where);
    expect(serialized).toContain("FRONT_DELTS");
    expect(serialized).toContain("SIDE_DELTS");
    expect(serialized).toContain("REAR_DELTS");
  });

  it("combines muscle and equipment facet filters", () => {
    const filters = parseExerciseFilters(
      new URLSearchParams([
        ["muscle", "CHEST"],
        ["equipment", "DUMBBELL"],
      ])
    );
    const where = buildExerciseWhere(filters);
    expect(where.AND).toBeDefined();
    expect(Array.isArray(where.AND)).toBe(true);
  });

  it("excludes exercises requiring equipment the user does not own when equipmentOwnedOnly is set", () => {
    const filters = parseExerciseFilters(new URLSearchParams({ owned: "1" }));
    const where = buildExerciseWhere(filters, ["DUMBBELL", "BODYWEIGHT"]);

    const clause = (where.AND as Array<{ NOT?: { equipment?: { hasSome?: string[] } } }>).find((c) => c.NOT);
    const notOwnedList = clause?.NOT?.equipment?.hasSome ?? [];

    expect(notOwnedList).toContain("BARBELL");
    expect(notOwnedList).not.toContain("DUMBBELL");
    expect(notOwnedList).not.toContain("BODYWEIGHT");
  });
});

describe("categories", () => {
  it("reads the category param and ignores unknown values", () => {
    expect(parseExerciseFilters(new URLSearchParams("category=MOBILITY")).category).toBe("MOBILITY");
    expect(parseExerciseFilters(new URLSearchParams("category=NOPE")).category).toBeUndefined();
  });

  it("filters by category", () => {
    const where = buildExerciseWhere(parseExerciseFilters(new URLSearchParams("category=CARDIO")));
    expect(JSON.stringify(where)).toContain('"category":"CARDIO"');
  });

  it("maps search words like 'stretch' and 'cardio' to their section", () => {
    expect(JSON.stringify(buildExerciseWhere(parseExerciseFilters(new URLSearchParams("q=stretch"))))).toContain(
      '"category":"MOBILITY"'
    );
    expect(JSON.stringify(buildExerciseWhere(parseExerciseFilters(new URLSearchParams("q=cardio"))))).toContain(
      '"category":"CARDIO"'
    );
  });
});

describe("relevance ranking", () => {
  it("is on for a text search without an explicit sort, off otherwise", () => {
    expect(parseExerciseFilters(new URLSearchParams("q=swing")).relevance).toBe(true);
    expect(parseExerciseFilters(new URLSearchParams("q=swing&sort=name-asc")).relevance).toBe(false);
    expect(parseExerciseFilters(new URLSearchParams("muscle=GLUTES")).relevance).toBe(false);
  });

  it("puts the exact name first, then prefix matches, then word matches", () => {
    const names = [
      "Double Kettlebell Swing Snatch",
      "One Arm Kettlebell Swing",
      "Kettlebell Swing Clean",
      "Goblet Squat",
      "Kettlebell Swing",
    ].map((name) => ({ name }));
    expect(rankByRelevance(names, "kettlebell swing").map((n) => n.name)).toEqual([
      "Kettlebell Swing",
      "Kettlebell Swing Clean",
      "One Arm Kettlebell Swing",
      "Double Kettlebell Swing Snatch",
      "Goblet Squat",
    ]);
  });

  it("ignores case and punctuation when matching", () => {
    const names = [{ name: "Push-Up" }, { name: "Archer Push Ups" }];
    expect(rankByRelevance(names, "push up")[0].name).toBe("Push-Up");
  });
});
