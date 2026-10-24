import { test, expect, type Page } from "@playwright/test";

async function signUpWithWorkout(page: Page) {
  const email = `e2e-builder-${Date.now()}@example.com`;
  const registered = await page.request.post("/api/auth/register", {
    data: { name: "E2E Builder", email, password: "TestPassword123!" },
  });
  expect(registered.ok()).toBeTruthy();
  await page.goto("/login?callbackUrl=%2Fworkouts");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("TestPassword123!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/workouts");

  const created = await page.request.post("/api/workouts", { data: { name: "E2E Builder Day", scheduledWeekdays: [1] } });
  const { workout } = (await created.json()) as { workout: { id: string } };
  const ids = await page.request.get("/api/exercises?q=Barbell%20Bench%20Press&pageSize=1");
  const plankRes = await page.request.get("/api/exercises?q=Plank&pageSize=1");
  const benchId = ((await ids.json()) as { items: { id: string }[] }).items[0].id;
  const plankId = ((await plankRes.json()) as { items: { id: string }[] }).items[0].id;
  for (const exerciseId of [benchId, plankId]) {
    const added = await page.request.post(`/api/workouts/${workout.id}/exercises`, { data: { exerciseId } });
    expect(added.status()).toBe(201);
  }
  return workout.id;
}

/** The builder is client-rendered on top of server HTML; retry the first tap until it's wired up. */
async function tapWhenReady(page: Page, tap: () => Promise<void>, ready: () => Promise<void>) {
  await expect(async () => {
    await tap();
    await ready();
  }).toPass();
}

test.describe("Workout builder", () => {
  test.setTimeout(90_000);

  test("desktop: panel edits save on their own, swap, remove with undo, reorder, rename", async ({ page }) => {
    await page.setViewportSize({ width: 1300, height: 900 });
    const workoutId = await signUpWithWorkout(page);
    try {
      await page.goto(`/workouts/${workoutId}`);
      const hero = page.getByRole("region", { name: "Workout" });
      await expect(hero.getByText("Your own · Every Mon")).toBeVisible();
      await expect(hero.getByText(/^2 exercises · \d+ sets · about \d+ min$/)).toBeVisible();

      // The first exercise is open in the side panel; + saves without a Save button.
      const panel = page.getByRole("complementary", { name: "Exercise settings" });
      await expect(panel.getByRole("heading", { name: /Bench Press/ })).toBeVisible();
      const sets = panel.getByLabel("Sets", { exact: true });
      const before = Number(await sets.inputValue());
      const setsSaved = page.waitForResponse((r) => r.request().method() === "PATCH" && r.url().includes("/exercises/"));
      await tapWhenReady(
        page,
        () => panel.getByRole("button", { name: "More sets" }).click(),
        () => expect(sets).toHaveValue(String(before + 1), { timeout: 1000 })
      );
      await setsSaved;
      await panel.getByLabel("Notes").fill("Pause on the chest");
      const notesSaved = page.waitForResponse((r) => r.request().method() === "PATCH" && r.url().includes("/exercises/"));
      await panel.getByLabel("Notes").blur();
      await notesSaved;
      await expect(page.getByText("Saved", { exact: true })).toBeVisible();
      await page.reload();
      await expect(panel.getByLabel("Sets", { exact: true })).toHaveValue(String(before + 1));
      await expect(panel.getByLabel("Notes")).toHaveValue("Pause on the chest");

      // Swap to the first suggestion without leaving the page.
      const firstSwap = panel.getByRole("button", { name: /^Swap to / }).first();
      const swapName = ((await firstSwap.getAttribute("aria-label")) ?? "").replace("Swap to ", "");
      await firstSwap.click();
      await expect(page.getByText(`Swapped to ${swapName}`)).toBeVisible();
      await expect(panel.getByRole("heading", { name: swapName })).toBeVisible();

      // Edit list: remove the plank, then undo puts it back in place.
      await page.getByRole("button", { name: "Edit list" }).click();
      await page.getByRole("button", { name: "Remove Plank" }).click();
      await expect(page.getByRole("list", { name: "Exercises in this workout" }).getByText("Plank")).toHaveCount(0);
      await page.getByRole("button", { name: "Undo" }).click();
      const items = page.getByRole("list", { name: "Exercises in this workout" }).getByRole("listitem");
      await expect(items).toHaveCount(2);
      await expect(items.nth(1)).toContainText("Plank");

      // Keyboard reorder: pick up the plank's handle and move it to the top.
      const reordered = page.waitForResponse((r) => r.url().endsWith("/exercises/reorder"));
      await page.getByRole("button", { name: "Reorder Plank" }).focus();
      // dnd-kit starts listening for arrows after the pick-up; give each step a moment.
      await page.keyboard.press("Space");
      await page.waitForTimeout(200);
      await page.keyboard.press("ArrowUp");
      await page.waitForTimeout(200);
      await page.keyboard.press("Space");
      await reordered;
      await expect(items.nth(0)).toContainText("Plank");
      await page.getByRole("button", { name: "Done" }).click();
      await page.reload();
      await expect(page.getByRole("list", { name: "Exercises in this workout" }).getByRole("listitem").nth(0)).toContainText("Plank");

      // Rename from the panel.
      await page.getByRole("button", { name: "Rename" }).click();
      const rename = page.getByRole("dialog", { name: "Rename workout" });
      await rename.getByLabel("Name").fill("E2E Renamed Day");
      await rename.getByRole("button", { name: "Save" }).click();
      await expect(hero.getByRole("heading", { name: "E2E Renamed Day" })).toBeVisible();
    } finally {
      await page.request.delete("/api/profile/delete");
    }
  });

  test("phone: exercise sheet, and edit mode hides the dock until Done", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const workoutId = await signUpWithWorkout(page);
    try {
      await page.goto(`/workouts/${workoutId}`);
      const sheet = page.getByRole("dialog", { name: "Plank" });
      await tapWhenReady(
        page,
        () => page.getByRole("button", { name: /^Plank/ }).click(),
        () => expect(sheet).toBeVisible({ timeout: 1000 })
      );
      await expect(sheet.getByText("Seconds, from")).toBeVisible();
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "Edit", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Editing E2E Builder Day" })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Primary" })).toBeHidden();
      await page.getByRole("button", { name: "Done" }).click();
      await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();

      // Nothing is covered at the bottom: the last exercise's card clears the dock.
      const last = page.getByRole("button", { name: "Add exercise", exact: true });
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const dock = await page.getByRole("navigation", { name: "Primary" }).boundingBox();
      const add = await last.boundingBox();
      expect(add!.y + add!.height).toBeLessThanOrEqual(dock!.y);
    } finally {
      await page.request.delete("/api/profile/delete");
    }
  });
});
