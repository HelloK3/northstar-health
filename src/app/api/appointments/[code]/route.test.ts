import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getAvailability } from "@/lib/availability";
import { DELETE, PATCH } from "./route";

/* Tests for rescheduling (PATCH) and canceling (DELETE) an appointment. */

vi.mock("@/lib/latency", () => ({ simulateLatency: () => Promise.resolve() }));

const TODAY = new Date(2026, 2, 5, 9, 0);
beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(TODAY);
});
afterAll(() => vi.useRealTimers());

const CODE = "NS-AB12CD";
const openDay = getAvailability("amara-okafor", TODAY).find((d) => d.slots.length > 0)!;
const context = (code = CODE) => ({ params: Promise.resolve({ code }) });

function patch(body: unknown, code = CODE) {
  const request = new Request(`http://localhost/api/appointments/${code}`, {
    method: "PATCH",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return PATCH(request, context(code));
}

describe("PATCH /api/appointments/:code (reschedule)", () => {
  it("moves the appointment to an open time (200)", async () => {
    const res = await patch({ providerId: "amara-okafor", date: openDay.date, time: openDay.slots[0].time });
    expect(res.status).toBe(200);
    const { appointment } = await res.json();
    expect(appointment).toMatchObject({ confirmationCode: CODE, date: openDay.date, time: openDay.slots[0].time });
  });

  it("rejects a time that was never offered (409)", async () => {
    const res = await patch({ providerId: "amara-okafor", date: openDay.date, time: "03:00" });
    expect(res.status).toBe(409);
  });

  it("rejects a day in the past (409)", async () => {
    const res = await patch({ providerId: "amara-okafor", date: "2026-03-02", time: "09:00" });
    expect(res.status).toBe(409);
  });

  it("rejects an unknown provider (404)", async () => {
    const res = await patch({ providerId: "dr-nobody", date: openDay.date, time: openDay.slots[0].time });
    expect(res.status).toBe(404);
  });

  it("rejects a malformed confirmation code (404)", async () => {
    const res = await patch({ providerId: "amara-okafor", date: openDay.date, time: "09:00" }, "not-a-code");
    expect(res.status).toBe(404);
  });

  it("rejects a body that isn't JSON (400)", async () => {
    const res = await patch("{oops");
    expect(res.status).toBe(400);
  });
});

describe("DELETE /api/appointments/:code (cancel)", () => {
  it("cancels with 204 No Content", async () => {
    const res = await DELETE(new Request(`http://localhost/api/appointments/${CODE}`), context());
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
  });

  it("rejects a malformed confirmation code (404)", async () => {
    const res = await DELETE(new Request("http://localhost/api/appointments/x"), context("x"));
    expect(res.status).toBe(404);
  });
});
