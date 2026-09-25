import { test, expect } from "@playwright/test";

test.describe("Guest exercise discovery", () => {
  test("guest can search exercises and open an exercise detail page without signing in", async ({ page }) => {
    await page.goto("/exercises");
    // The catalog page has no page-level heading (a nav "Exercises" link is not the page content) -
    // the results-count paragraph confirms the catalog actually loaded with real data instead.
    await expect(page.getByText(/\d+ exercises/)).toBeVisible();

    const search = page.getByRole("searchbox", { name: "Search exercises" });
    await search.fill("bench press");
    await page.waitForTimeout(500);

    await expect(page.getByText(/Barbell Bench Press/i).first()).toBeVisible();
    await page.getByText("Barbell Bench Press", { exact: true }).first().click();

    await expect(page).toHaveURL(/\/exercises\/barbell-bench-press/);
    await expect(page.getByRole("heading", { name: "Barbell Bench Press" })).toBeVisible();
    await expect(page.getByText(/Retract.*Lower to chest.*Drive up/)).toBeVisible();

    // "Setup" lives under the "How To" tab, not shown by default (Overview is the default tab).
    await page.getByRole("tab", { name: "How To" }).click();
    await expect(page.getByRole("heading", { name: "Setup" })).toBeVisible();
  });

  test("guest is redirected to login when trying to add an exercise to a workout", async ({ page }) => {
    await page.goto("/exercises/barbell-bench-press");
    await page.getByRole("button", { name: /Add to Workout/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
