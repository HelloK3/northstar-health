import { expect, test } from "@playwright/test";

/*
 * The most important user journey, tested from start to finish:
 * find a doctor -> open their profile -> book -> see the confirmation -> see it in the portal.
 */
test("a patient can book an appointment and see it in the portal", async ({ page }) => {
  await page.goto("/providers/amara-okafor");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Dr. Amara Okafor");
  await page.getByRole("link", { name: "Book online" }).click();

  // Step 1: visit details
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Book with Dr. Amara Okafor");
  await page.getByRole("button", { name: "Continue" }).click();
  // (filter by text: Next.js adds its own hidden role="alert" route announcer to every page)
  await expect(page.getByRole("alert").filter({ hasText: "Choose a visit type" })).toBeVisible();
  await page.getByText("New patient visit").click();
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 2: date and time (loaded from the availability API)
  await expect(page.getByRole("heading", { name: /date & time/i })).toBeFocused();
  const firstTime = page.getByText(/^\d{1,2}:\d{2} [AP]M$/).first();
  const chosenTime = await firstTime.textContent();
  await firstTime.click();
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 3: patient details, first submitted empty to check validation
  await page.getByRole("button", { name: "Continue" }).click();
  const summary = page.locator("#error-summary");
  await expect(summary).toBeFocused();
  await expect(summary).toContainText("There are 6 problems with your information:");
  await page.getByRole("textbox", { name: "First name" }).fill("Test");
  await page.getByRole("textbox", { name: "Last name" }).fill("Patient");
  await page.getByLabel(/date of birth/i).fill("1990-04-12");
  await page.getByRole("combobox", { name: "Insurance" }).selectOption("Medicare");
  await page.getByRole("textbox", { name: "Email" }).fill("test@example.com");
  await page.getByRole("textbox", { name: "Mobile phone" }).fill("(612) 555-0199");
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 4: review and confirm
  await expect(page.getByRole("heading", { name: /review/i })).toBeVisible();
  await expect(page.getByText(`at ${chosenTime}`)).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirm appointment" }).click();

  // Confirmation
  await expect(page).toHaveURL(/\/appointments\/confirmation\?code=NS-/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You're booked, Test!");
  const code = await page.getByText(/^NS-[A-Z0-9]{6}$/).textContent();

  // Portal: signed out first, then the demo sign-in shows the appointment
  await page.getByRole("link", { name: "View in patient portal" }).click();
  await expect(page.getByText("Please sign in to see your portal")).toBeVisible();
  await page.getByRole("link", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Continue with the demo account" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back, Jordan");
  await expect(page.getByText(`Confirmation ${code}`)).toBeVisible();
});

test("a provider who isn't taking new patients can only be booked for follow-ups", async ({ page }) => {
  await page.goto("/providers/samuel-whitehorse/book");
  await expect(page.getByRole("radio", { name: /new patient visit/i })).toBeDisabled();
  await expect(page.getByText("Not accepting new patients right now")).toBeVisible();
});
