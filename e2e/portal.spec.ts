import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";

/*
 * Managing an existing appointment from the patient portal: reschedule it,
 * then cancel it. Instead of clicking through the whole booking flow again
 * (booking.spec.ts covers that), we book through the API and put the result
 * in the browser's storage, like the booking flow would.
 */
// Run the whole journey in both themes, scanning each screen for accessibility problems on the way.
for (const colorScheme of ["light", "dark"] as const) {
  test(`a patient can reschedule and then cancel an appointment (${colorScheme} theme)`, async ({ page, request }) => {
    await page.emulateMedia({ colorScheme });
    // Book the first open time through the real API
    const { days } = await (await request.get("/api/providers/amara-okafor/availability")).json();
    const openDays = days.filter((d: { slots: unknown[] }) => d.slots.length > 0);
    const res = await request.post("/api/appointments", {
      data: {
        providerId: "amara-okafor",
        locationId: "northgate-clinic",
        visitType: "follow-up",
        date: openDays[0].date,
        time: openDays[0].slots[0].time,
        reason: "",
        patient: {
          firstName: "Jordan",
          lastName: "Rivera",
          dateOfBirth: "1990-04-12",
          email: "jordan@example.com",
          phone: "(612) 555-0100",
          insurance: "Medicare",
        },
      },
    });
    expect(res.status()).toBe(201);
    const { appointment } = await res.json();

    // Signed in, with that appointment saved in this browser
    await page.addInitScript((saved) => {
      if (sessionStorage.getItem("seeded")) return; // only once, so later changes aren't overwritten
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("northstar:appointments", JSON.stringify([saved]));
      localStorage.setItem(
        "northstar:demo-session",
        JSON.stringify({ name: "Jordan Rivera", email: "jordan@example.com" }),
      );
    }, appointment);

    await page.goto("/portal/dashboard");
    await expect(page.getByText(`Confirmation ${appointment.confirmationCode}`)).toBeVisible();
    await expectNoAxeViolations(page);

    // ---- Reschedule ----
    await page.getByRole("link", { name: /^Reschedule appointment on/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Reschedule appointment");
    await expect(page.getByRole("radio", { name: /your current time/ })).toBeDisabled();
    await expectNoAxeViolations(page);

    // Pick the first time on the next open day
    await page.locator(`label:has(input[name="date"][value="${openDays[1].date}"])`).click();
    const newTime = await page
      .getByText(/^\d{1,2}:\d{2} [AP]M$/)
      .first()
      .textContent();
    await page
      .getByText(/^\d{1,2}:\d{2} [AP]M$/)
      .first()
      .click();
    await page.getByRole("button", { name: "Confirm new time" }).click();

    await expect(page).toHaveURL("/portal/dashboard");
    const notice = page.getByRole("status").filter({ hasText: "Rescheduled" });
    await expect(notice).toContainText(`at ${newTime}`);

    // ---- Cancel ----
    await page.getByRole("button", { name: /^Cancel appointment on/ }).click();
    const dialog = page.getByRole("dialog", { name: "Cancel this appointment?" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Keep appointment" })).toBeFocused();
    await expectNoAxeViolations(page);
    await dialog.getByRole("button", { name: "Cancel appointment" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("status").filter({ hasText: "Canceled your appointment" })).toBeVisible();
    await expect(page.getByText("No upcoming appointments")).toBeVisible();
  });
}
