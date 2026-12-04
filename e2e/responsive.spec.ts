import { expect, test } from "@playwright/test";

/*
 * No page should be wider than the screen. Sideways scrolling on a phone is a
 * common, easy-to-miss bug (WCAG 1.4.10 Reflow). This test caught one in the
 * booking calendar.
 */
const pages = [
  "/",
  "/providers",
  "/providers/amara-okafor",
  "/providers/amara-okafor/book",
  "/locations",
  "/locations/northstar-medical-center",
  "/portal",
  "/design-system",
];

for (const path of pages) {
  test(`${path} fits the screen without sideways scrolling`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    // Compare with the device's screen width: on phones the browser quietly widens
    // (and zooms out) its layout to fit oversized content, so the page's own width can't be trusted.
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(page.viewportSize()!.width);
  });
}

test("the booking calendar scrolls inside its own row instead of widening the page", async ({ page }) => {
  await page.goto("/providers/amara-okafor/book");
  await page.getByText("New patient visit").click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("group", { name: "Choose a day" })).toBeVisible();
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(page.viewportSize()!.width);
});
