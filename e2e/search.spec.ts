import { expect, test } from "@playwright/test";

test.describe("provider search", () => {
  test("homepage search takes you to filtered results", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("searchbox", { name: "Condition, specialty, or name" }).fill("knee pain");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page).toHaveURL(/\/providers\?q=knee\+pain/);
    await expect(page.getByRole("heading", { name: /2 providers matching “knee pain”/ })).toBeVisible();
  });

  test("filters update the results and the URL, and can be cleared", async ({ page, isMobile }) => {
    await page.goto("/providers");
    await expect(page.getByRole("heading", { name: "16 providers", exact: true })).toBeVisible();

    if (isMobile) await page.getByRole("button", { name: /show filters/i }).click();
    await page.getByRole("combobox", { name: "Specialty" }).selectOption("cardiology");
    await expect(page).toHaveURL(/specialty=cardiology/);
    await expect(page.getByRole("heading", { name: /2 providers in Cardiology/ })).toBeVisible();

    await page.getByText("Offers video visits").click();
    await expect(page).toHaveURL(/telehealth=1/);
    await expect(page.getByRole("heading", { name: /1 provider in Cardiology/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Dr. Priya Raman, MD, FACC" })).toBeVisible();

    // The URL alone recreates the same search: shareable and bookmarkable
    await page.reload();
    await expect(page.getByRole("heading", { name: /1 provider in Cardiology/ })).toBeVisible();
  });

  test("shows a helpful empty state when nothing matches", async ({ page }) => {
    await page.goto("/providers?q=zzzz");
    await expect(page.getByRole("heading", { name: "No providers match your search" })).toBeVisible();
    await page.getByRole("link", { name: "Clear all filters" }).click();
    await expect(page.getByRole("heading", { name: "16 providers", exact: true })).toBeVisible();
  });

  test("an unknown provider shows a friendly not-found page", async ({ page }) => {
    await page.goto("/providers/not-a-real-doctor");
    await expect(page.getByRole("heading", { name: "We couldn't find that provider" })).toBeVisible();
  });
});
