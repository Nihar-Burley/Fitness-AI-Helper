import { describe, it, expect } from "vitest";
import { slugify } from "./slug";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Barbell Bench Press")).toBe("barbell-bench-press");
  });

  it("collapses punctuation runs into a single hyphen", () => {
    expect(slugify("Close-Grip Bench Press")).toBe("close-grip-bench-press");
    expect(slugify("Push-Up")).toBe("push-up");
  });

  it("trims leading and trailing hyphens", () => {
    expect(slugify("  !Deadlift!  ")).toBe("deadlift");
  });
});
