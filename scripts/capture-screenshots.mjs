/*
 * Captures the screenshots and booking GIF used by the case study page and README.
 *
 *   npm run build && npm run start -- -p 3100   (in one terminal)
 *   npm run screenshots                         (in another)
 *
 * Images go to src/app/case-study/images/. The GIF needs ffmpeg installed.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const OUT = path.resolve("src/app/case-study/images");
const VIDEO_DIR = path.resolve("test-results/screenshot-video");
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

async function shoot(name, url, { mobile = false, dark = false, before, fullPage = false } = {}) {
  const context = await browser.newContext({
    colorScheme: dark ? "dark" : "light",
    ...(mobile
      ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
      : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }),
  });
  const page = await context.newPage();
  await page.goto(BASE + url, { waitUntil: "networkidle" });
  if (before) await before(page);
  await page.waitForTimeout(400); // let skeletons and transitions settle
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage });
  await context.close();
  console.log("saved", name);
}

/** Pick a visit type and move to the date & time step. */
async function toDateStep(page) {
  await page.getByText("New patient visit").click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText(/^\d{1,2}:\d{2} [AP]M$/).first().waitFor();
}

await shoot("home", "/");
await shoot("search", "/providers?specialty=primary-care&telehealth=1");
await shoot("profile", "/providers/amara-okafor");
await shoot("booking-time", "/providers/amara-okafor/book", {
  before: async (page) => {
    await toDateStep(page);
    await page.getByText(/^\d{1,2}:\d{2} [AP]M$/).nth(1).click();
  },
});
await shoot("booking-errors", "/providers/amara-okafor/book", {
  before: async (page) => {
    await toDateStep(page);
    await page.getByText(/^\d{1,2}:\d{2} [AP]M$/).first().click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator("#error-summary").waitFor();
    await page.getByRole("heading", { name: /your information/i }).evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.evaluate(() => window.scrollBy(0, -110));
  },
});
await shoot("design-system", "/design-system");
await shoot("home-dark", "/", { dark: true });
await shoot("booking-time-dark", "/providers/amara-okafor/book", {
  dark: true,
  before: async (page) => {
    await toDateStep(page);
    await page.getByText(/^\d{1,2}:\d{2} [AP]M$/).nth(1).click();
  },
});
await shoot("dashboard", "/portal", {
  before: async (page) => {
    // Sign in to the demo portal with two upcoming appointments
    const { days } = await (await page.request.get(`${BASE}/api/providers/amara-okafor/availability`)).json();
    const open = days.filter((d) => d.slots.length > 0);
    const appointment = (code, day) => ({
      confirmationCode: code,
      createdAt: new Date().toISOString(),
      providerId: "amara-okafor",
      locationId: "northgate-clinic",
      visitType: "follow-up",
      date: day.date,
      time: day.slots[0].time,
      reason: "",
      patient: { firstName: "Jordan", lastName: "Rivera", dateOfBirth: "1990-04-12", email: "jordan@example.com", phone: "(612) 555-0100", insurance: "Medicare" },
    });
    await page.evaluate(
      ([appointments]) => {
        localStorage.setItem("northstar:appointments", JSON.stringify(appointments));
        localStorage.setItem("northstar:demo-session", JSON.stringify({ name: "Jordan Rivera", email: "jordan@example.com" }));
      },
      [[appointment("NS-7K2Q9D", open[0]), appointment("NS-4XP8LM", open[3])]],
    );
    await page.goto(`${BASE}/portal/dashboard`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /^Cancel appointment on/ }).first().click();
    await page.getByRole("dialog").waitFor();
  },
});
await shoot("mobile-home", "/", { mobile: true });
await shoot("mobile-booking", "/providers/amara-okafor/book", {
  mobile: true,
  before: async (page) => {
    await toDateStep(page);
    await page.getByText(/^\d{1,2}:\d{2} [AP]M$/).nth(1).click();
    await page.getByRole("heading", { name: /date & time/i }).evaluate((el) => el.scrollIntoView({ block: "start" }));
  },
});

// ---- Booking GIF: record a video of the main journey, then convert it ----
rmSync(VIDEO_DIR, { recursive: true, force: true });
const context = await browser.newContext({
  colorScheme: "light",
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 800 } },
});
const page = await context.newPage();
const pause = (ms = 700) => page.waitForTimeout(ms);
await page.goto(`${BASE}/providers/amara-okafor/book`, { waitUntil: "networkidle" });
await pause(1000);
await page.getByText("New patient visit").click();
await pause();
await page.getByRole("button", { name: "Continue" }).click();
await page.getByText(/^\d{1,2}:\d{2} [AP]M$/).first().waitFor();
await pause();
await page.getByText(/^\d{1,2}:\d{2} [AP]M$/).nth(1).click();
await pause();
await page.getByRole("button", { name: "Continue" }).click();
await pause(500);
for (const [label, value] of [
  ["First name", "Jordan"],
  ["Last name", "Rivera"],
]) {
  await page.getByRole("textbox", { name: label }).pressSequentially(value, { delay: 40 });
}
await page.getByLabel(/date of birth/i).fill("1990-04-12");
await page.getByRole("combobox", { name: "Insurance" }).selectOption("Medicare");
await page.getByRole("textbox", { name: "Email" }).pressSequentially("jordan@example.com", { delay: 25 });
await page.getByRole("textbox", { name: "Mobile phone" }).pressSequentially("6125550100", { delay: 25 });
await pause(400);
await page.getByRole("button", { name: "Continue" }).click();
await pause(1000);
await page.getByRole("checkbox").check();
await pause(400);
await page.getByRole("button", { name: "Confirm appointment" }).click();
await page.waitForURL(/confirmation/);
await pause(2000);
await context.close();
await browser.close();

const video = readdirSync(VIDEO_DIR).find((f) => f.endsWith(".webm"));
const webm = path.join(VIDEO_DIR, "booking.webm");
renameSync(path.join(VIDEO_DIR, video), webm);
execFileSync("ffmpeg", [
  "-y", "-loglevel", "error", "-i", webm,
  "-vf", "fps=10,scale=880:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer:bayer_scale=4",
  path.join(OUT, "booking-flow.gif"),
]);
console.log("saved booking-flow.gif");
