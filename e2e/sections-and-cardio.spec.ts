import { test, expect } from "@playwright/test";

test.describe("Mobility and cardio sections", () => {
  test("the catalog's section tabs filter to stretches and to cardio", async ({ page }) => {
    await page.goto("/exercises");
    const sections = page.getByRole("group", { name: "Exercise type" });

    await sections.getByRole("button", { name: "Mobility" }).click();
    await expect(page).toHaveURL(/category=MOBILITY/);
    await expect(page.getByRole("heading", { name: "Banded Chest Stretch" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Barbell Bench Press" })).toHaveCount(0);

    await sections.getByRole("button", { name: "Cardio" }).click();
    await expect(page).toHaveURL(/category=CARDIO/);
    await expect(page.getByRole("heading", { name: "Treadmill Run" })).toBeVisible();
  });

  test("a treadmill run is logged in km and minutes, with no rest timer", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Name").fill("E2E Cardio User");
    await page.getByLabel("Email").fill(`e2e-cardio-${Date.now()}@example.com`);
    await page.getByLabel("Password").fill("TestPassword123!");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL("/workouts");

    await page.goto("/workouts/new");
    await page.getByLabel("Workout name").fill("E2E Cardio Day");
    await page.getByRole("button", { name: "Create workout" }).click();
    await expect(page).toHaveURL(/\/workouts\/[a-z0-9]+$/);

    const dialog = page.getByRole("dialog", { name: "Add Exercise" });
    await page.getByRole("button", { name: "Add Exercise" }).click();
    await dialog.getByPlaceholder("Search exercises...").fill("Treadmill Run");
    await page.waitForTimeout(500);
    await dialog.getByRole("button", { name: "Add", exact: true }).first().click();
    await dialog.getByRole("button", { name: "Close" }).last().click();

    // Cardio starts as one 20-30 minute block with no rest.
    await expect(page.getByText(/1 × 20-30 min · Rest 0s/)).toBeVisible();

    await page.getByRole("button", { name: "Start Workout" }).click();
    await expect(page).toHaveURL(/\/workout\/session\//);

    await expect(page.getByRole("spinbutton", { name: "Distance (km)" })).toBeVisible();
    await expect(page.getByRole("spinbutton", { name: "Time (min)" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start session timer" })).toBeVisible();

    await page.getByRole("spinbutton", { name: "Distance (km)" }).fill("5");
    await page.getByRole("spinbutton", { name: "Time (min)" }).fill("25");
    await page.getByRole("button", { name: "Complete Set" }).click();

    await expect(page.getByText("Set 1: 25:00 · 5 km")).toBeVisible();
    await expect(page.getByText(/New PR! Treadmill Run: 25:00 · 5 km/)).toBeVisible();
    await expect(page.getByText("Rest", { exact: true })).toHaveCount(0);
  });
});
