import { test, expect } from "@playwright/test";

test.describe("Workouts list, plans and new workout", () => {
  test.setTimeout(90_000);

  test("empty state, new workout sheet with repeat days, add a plan, duplicate and archive", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const email = `e2e-workouts-${Date.now()}@example.com`;
    const registered = await page.request.post("/api/auth/register", {
      data: { name: "E2E Workouts", email, password: "TestPassword123!" },
    });
    expect(registered.ok()).toBeTruthy();
    await page.goto("/login?callbackUrl=%2Fworkouts");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("TestPassword123!");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL("/workouts");

    try {
      // A new account sees both ways to begin.
      await expect(page.getByText("No workouts yet")).toBeVisible();
      await expect(page.getByRole("link", { name: "Add a ready-made plan" })).toBeVisible();

      // "+" opens the bottom sheet; repeat days are saved with the new workout.
      // Signed-in pages keep a sync request open, so retry the tap until hydration wires it up.
      const sheet = page.getByRole("dialog", { name: "New workout" });
      await expect(async () => {
        await page.getByRole("button", { name: "New workout" }).click();
        await expect(sheet).toBeVisible({ timeout: 1000 });
      }).toPass();
      await sheet.getByRole("button", { name: "Create and add exercises" }).click();
      await expect(sheet.getByText("Give your workout a name.")).toBeVisible();
      await sheet.getByLabel("Name", { exact: true }).fill("E2E Leg Day");
      await sheet.getByRole("button", { name: "Monday" }).click();
      await sheet.getByRole("button", { name: "Thursday" }).click();
      await sheet.getByRole("button", { name: "Create and add exercises" }).click();
      await expect(page).toHaveURL(/\/workouts\/[a-z0-9]+$/);

      await page.goto("/workouts");
      const list = page.getByRole("list", { name: "Your workouts" });
      const legDay = list.locator("article").filter({ hasText: "E2E Leg Day" });
      await expect(legDay.getByText("Your own", { exact: true })).toBeVisible();
      await expect(legDay.getByText("No exercises yet")).toBeVisible();
      await expect(legDay.getByText("Every Mon and Thu · Never done")).toBeVisible();

      // Plans: the switch leads there, the first plan is open, and adding it lands back on the list.
      await page.getByRole("link", { name: "Plans" }).click();
      await expect(page).toHaveURL("/workouts/templates");
      await expect(page.getByText("1 day a week · about 29 min")).toBeVisible();
      await expect(async () => {
        await page.getByRole("button", { name: "3-Day Full Body" }).click();
        await expect(page.getByText("Full Body B")).toBeVisible({ timeout: 1000 });
      }).toPass();
      await page.getByRole("button", { name: "Add these 3 workouts" }).click();
      await expect(page).toHaveURL("/workouts");
      await expect(list.getByText("From 3-Day Full Body")).toHaveCount(3);
      await expect(page.getByText(/^4 workouts/)).toBeVisible();

      // Duplicate and archive from the ⋯ menu; archiving asks first.
      await page.getByRole("button", { name: "More for E2E Leg Day" }).click();
      await page.getByRole("menuitem", { name: "Duplicate" }).click();
      await expect(list.locator("article").filter({ hasText: "E2E Leg Day" })).toHaveCount(2);

      await page.getByRole("button", { name: "More for E2E Leg Day" }).first().click();
      await page.getByRole("menuitem", { name: "Archive" }).click();
      const confirm = page.getByRole("alertdialog");
      await expect(confirm.getByText("Its history and progress data are never affected.")).toBeVisible();
      await confirm.getByRole("button", { name: "Archive" }).click();
      await expect(list.locator("article").filter({ hasText: "E2E Leg Day" })).toHaveCount(1);
    } finally {
      await page.request.delete("/api/profile/delete");
    }
  });

  test("guests can browse plans and are sent to sign in to add one", async ({ page }) => {
    await page.goto("/workouts/templates");
    await expect(page.getByRole("heading", { name: "Plans", level: 1 })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Workouts sections" })).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Add these 4 workouts" }).click();
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fworkouts%2Ftemplates/);
  });
});
