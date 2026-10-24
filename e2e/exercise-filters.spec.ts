import { test, expect } from "@playwright/test";

test.describe("Exercise catalog filters", () => {
  test("filter bar menus with live counts, load more, and clear", async ({ page }) => {
    await page.goto("/exercises");
    const count = page.getByText(/^\d+ exercises$/).first();
    const total = Number((await count.innerText()).split(" ")[0]);

    // The Muscle menu lists each muscle with the number of exercises it would give.
    await page.getByRole("button", { name: /^Muscle/ }).click();
    const chest = page.getByRole("checkbox", { name: /^Chest\s+\d+$/ });
    const chestCount = Number((await chest.innerText()).match(/\d+$/)![0]);
    await chest.click();
    await expect(page).toHaveURL(/muscle=CHEST/);
    await expect(count).toHaveText(`${chestCount} exercises`);
    await page.keyboard.press("Escape");
    expect(chestCount).toBeLessThan(total);

    // Load more keeps the page number in the URL and adds the next batch.
    await expect(page.getByText(`Showing 24 of ${chestCount}`)).toBeVisible();
    await page.getByRole("link", { name: /^Load \d+ more$/ }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText(new RegExp(`Showing ${Math.min(48, chestCount)} of ${chestCount}`))).toBeVisible();

    // The menu's Clear removes the muscle filter and starts from the top again.
    await page.getByRole("button", { name: /^Muscle: Chest/ }).click();
    await page.getByRole("button", { name: "Clear", exact: true }).click();
    await expect(page).not.toHaveURL(/muscle=CHEST/);
    await expect(page).not.toHaveURL(/page=/);
    await expect(count).toHaveText(`${total} exercises`);
  });

  test("phone: muscle chips and the filter sheet", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/exercises");
    await page.getByRole("button", { name: "Back", exact: true }).click();
    // "Back" covers lats, upper back and traps.
    await expect(page).toHaveURL(/muscle=LATS/);
    await expect(page).toHaveURL(/muscle=TRAPS/);

    await page.getByRole("button", { name: /^Filters/ }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByRole("checkbox", { name: /^Beginner/ }).click();
    await expect(page).toHaveURL(/difficulty=BEGINNER/);
    const show = sheet.getByRole("button", { name: /^Show \d+ exercises?$/ });
    await expect(show).toBeEnabled();
    const label = await show.innerText();
    await show.click();
    await expect(page.getByText(label.replace("Show ", ""), { exact: true })).toBeVisible();
  });
});
