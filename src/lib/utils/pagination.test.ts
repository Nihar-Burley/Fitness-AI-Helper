import { describe, expect, it } from "vitest";
import { paginationItems } from "./pagination";

describe("paginationItems", () => {
  it("lists every page when there are 7 or fewer", () => {
    expect(paginationItems(1, 6)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("collapses the middle around the current page", () => {
    expect(paginationItems(8, 17)).toEqual([1, "ellipsis-start", 7, 8, 9, "ellipsis-end", 17]);
  });

  it("keeps 7 items near the start and the end", () => {
    expect(paginationItems(1, 17)).toEqual([1, 2, 3, 4, 5, "ellipsis-end", 17]);
    expect(paginationItems(17, 17)).toEqual([1, "ellipsis-start", 13, 14, 15, 16, 17]);
  });

  it("never exceeds 7 items for any page", () => {
    for (let page = 1; page <= 40; page++) {
      expect(paginationItems(page, 40).length).toBeLessThanOrEqual(7);
    }
  });

  it("clamps an out-of-range current page", () => {
    expect(paginationItems(99, 17)).toEqual(paginationItems(17, 17));
  });
});
