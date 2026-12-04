import { describe, expect, it } from "vitest";
import type { AppointmentRequest } from "./types";
import { validatePatient } from "./validation";

const TODAY = new Date(2026, 2, 5);

const valid: AppointmentRequest["patient"] = {
  firstName: "Jordan",
  lastName: "Rivera",
  dateOfBirth: "1990-04-12",
  email: "jordan@example.com",
  phone: "(612) 555-0100",
  insurance: "Medicare",
};

const errorsFor = (patch: Partial<typeof valid>, reason = "") =>
  validatePatient({ ...valid, ...patch }, reason, TODAY);

describe("validatePatient", () => {
  it("accepts a complete, valid patient", () => {
    expect(errorsFor({})).toEqual({});
  });

  it("requires names, ignoring whitespace-only input", () => {
    expect(errorsFor({ firstName: "   ", lastName: "" })).toEqual({
      firstName: expect.any(String),
      lastName: expect.any(String),
    });
  });

  it.each(["", "not-a-date", "2027-01-01", "1850-06-01"])("rejects date of birth %j", (dateOfBirth) => {
    expect(errorsFor({ dateOfBirth }).dateOfBirth).toBeDefined();
  });

  it.each(["jordan", "jordan@", "jordan@example", "jordan example@x.com"])("rejects email %j", (email) => {
    expect(errorsFor({ email }).email).toBeDefined();
  });

  it.each(["6125550100", "612.555.0100", "+1 612 555 0100"])("accepts phone %j", (phone) => {
    expect(errorsFor({ phone }).phone).toBeUndefined();
  });

  it.each(["555-0100", "12345678901234"])("rejects phone %j", (phone) => {
    expect(errorsFor({ phone }).phone).toBeDefined();
  });

  it("only accepts insurance plans from the list", () => {
    expect(errorsFor({ insurance: "Self-pay" }).insurance).toBeUndefined();
    expect(errorsFor({ insurance: "Made Up Plan" }).insurance).toBeDefined();
  });

  it("limits the reason for visit to 500 characters", () => {
    expect(errorsFor({}, "x".repeat(500)).reason).toBeUndefined();
    expect(errorsFor({}, "x".repeat(501)).reason).toBeDefined();
  });
});
