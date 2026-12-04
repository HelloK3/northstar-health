import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";

/*
 * Automated accessibility audit with axe-core, the engine behind many
 * accessibility checkers. It scans each page against WCAG 2.2 A and AA
 * rules. Automated tools catch roughly a third of issues, so this
 * complements manual keyboard and screen reader testing rather than
 * replacing it.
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
  "/case-study",
];

// Every page is scanned in both themes: dark mode has its own color contrast to get right.
for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} theme`, () => {
    // The theme follows the system setting until the visitor picks one, so emulate that setting.
    test.use({ colorScheme });

    for (const path of pages) {
      test(`${path} has no detectable WCAG 2.2 AA violations`, async ({ page }) => {
        await page.goto(path);
        await page.waitForLoadState("networkidle"); // let streamed content and API data arrive
        await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
        await expectNoAxeViolations(page);
      });
    }
  });
}
