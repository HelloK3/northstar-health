import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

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
];

for (const path of pages) {
  test(`${path} has no detectable WCAG 2.2 AA violations`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle"); // let streamed content and API data arrive
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const summary = violations.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`);
    expect(summary).toEqual([]);
  });
}
