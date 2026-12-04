import { describe, expect, it } from "vitest";
import { formatDayParts, formatLongDate, formatPhoneHref, pluralize } from "./format";

describe("formatLongDate", () => {
  it("shows the same calendar day it was given, with no time-zone shift", () => {
    // new Date("2026-03-01") would be UTC midnight, the previous evening in the US.
    expect(formatLongDate("2026-03-01")).toBe("Sunday, March 1, 2026");
  });
});

describe("formatDayParts", () => {
  it("splits a date into the pieces the calendar picker shows", () => {
    expect(formatDayParts("2026-03-06")).toEqual({
      weekday: "Fri",
      month: "Mar",
      day: 6,
      full: "Friday, March 6",
    });
  });
});

describe("formatPhoneHref", () => {
  it("builds a tel: link with only digits and the US country code", () => {
    expect(formatPhoneHref("(612) 555-0110")).toBe("tel:+16125550110");
  });
});

describe("pluralize", () => {
  it("uses the singular only for exactly one", () => {
    expect(pluralize(0, "provider")).toBe("0 providers");
    expect(pluralize(1, "provider")).toBe("1 provider");
    expect(pluralize(2, "day", "days")).toBe("2 days");
  });
});
