import { test, expect } from "@playwright/test";

test.describe("Exercise detail: step by step", () => {
  test("desktop: choosing a step switches the picture between start and peak", async ({ page }) => {
    await page.goto("/exercises/barbell-bench-press");
    await expect(page.getByRole("heading", { name: "Barbell Bench Press" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Setup" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Execution" })).toBeVisible();

    // The steps are wired up after hydration; retry the first tap until it takes.
    await expect(async () => {
      await page.getByRole("button", { name: /Grip the bar slightly wider/ }).click();
      await expect(page.getByText("Start position · step 2")).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page.getByRole("button", { name: /Press the bar back up/ }).click();
    await expect(page.getByText("Peak position · step 6")).toBeVisible();

    // Guests don't get a "your numbers" strip.
    await expect(page.getByText("Last time", { exact: true })).toHaveCount(0);
  });

  test("phone: swipe cards with Previous / Next", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/exercises/barbell-bench-press");
    await expect(page.getByText("Setup · step 1 of 6")).toBeVisible();
    // Wait for the page's scripts, so the tap isn't lost before the carousel is interactive.
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Next" }).first().click();
    await expect(page.getByText("Setup · step 2 of 6")).toBeInViewport();
    await expect(page.getByRole("button", { name: "Add to workout" })).toBeVisible();
  });

  test("arriving to swap an exercise goes straight to the alternatives", async ({ page }) => {
    await page.goto("/exercises/barbell-bench-press?tab=alternatives");
    await expect(page.getByRole("heading", { name: "Can't use this equipment?" })).toBeInViewport();
  });
});
