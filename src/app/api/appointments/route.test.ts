import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getAvailability } from "@/lib/availability";
import type { AppointmentRequest } from "@/lib/types";
import { POST } from "./route";

/*
 * Tests for the booking API. Route handlers are plain functions that take a
 * web Request and return a Response, so we can call them directly, with
 * no server needed.
 */

// Skip the artificial network delay so the tests run instantly.
vi.mock("@/lib/latency", () => ({ simulateLatency: () => Promise.resolve() }));

// Freeze "today" so the same days are always open.
const TODAY = new Date(2026, 2, 5, 9, 0);
beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(TODAY);
});
afterAll(() => vi.useRealTimers());

const openDay = getAvailability("amara-okafor", TODAY).find((d) => d.slots.length > 0)!;
const fullDay = getAvailability("amara-okafor", TODAY).find((d) => d.slots.length === 0);

const valid: AppointmentRequest = {
  providerId: "amara-okafor",
  locationId: "northgate-clinic",
  visitType: "new-patient",
  date: openDay.date,
  time: openDay.slots[0].time,
  reason: "Annual checkup",
  patient: {
    firstName: "Jordan",
    lastName: "Rivera",
    dateOfBirth: "1990-04-12",
    email: "jordan@example.com",
    phone: "(612) 555-0100",
    insurance: "Medicare",
  },
};

async function book(body: unknown) {
  const res = await POST(
    new Request("http://localhost/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
  return { status: res.status, data: await res.json() };
}

describe("POST /api/appointments", () => {
  it("books a valid request and returns a confirmation code", async () => {
    const { status, data } = await book(valid);
    expect(status).toBe(201);
    expect(data.appointment.confirmationCode).toMatch(/^NS-[A-Z0-9]{6}$/);
    expect(data.appointment.patient.email).toBe("jordan@example.com");
  });

  it("rejects a body that isn't JSON (400)", async () => {
    expect((await book("{oops")).status).toBe(400);
  });

  it("rejects an unknown provider (404)", async () => {
    expect((await book({ ...valid, providerId: "nobody" })).status).toBe(404);
  });

  it("rejects a location the provider doesn't work at (422)", async () => {
    const { status, data } = await book({ ...valid, locationId: "riverbend-specialty" });
    expect(status).toBe(422);
    expect(data.error).toMatch(/location/i);
  });

  it("rejects a visit type the provider doesn't offer (422)", async () => {
    // Dr. Bell doesn't offer video visits
    const { status } = await book({ ...valid, providerId: "marcus-bell", locationId: "riverbend-specialty", visitType: "telehealth" });
    expect(status).toBe(422);
  });

  it("rejects a time that was never offered (409)", async () => {
    expect((await book({ ...valid, time: "07:00" })).status).toBe(409);
  });

  it("rejects dates in the past and fully booked days (409)", async () => {
    expect((await book({ ...valid, date: "2026-03-04" })).status).toBe(409);
    if (fullDay) expect((await book({ ...valid, date: fullDay.date })).status).toBe(409);
  });

  it("returns field-level errors for invalid patient details (422)", async () => {
    const { status, data } = await book({ ...valid, patient: { ...valid.patient, email: "nope", phone: "12" } });
    expect(status).toBe(422);
    expect(Object.keys(data.fieldErrors).sort()).toEqual(["email", "phone"]);
  });
});
