import { describe, expect, it } from "vitest";
import { formatTime, getAvailability, slotsForDay, toISODate } from "./availability";

// A fixed "today" (Thursday, March 5, 2026) so results never depend on when the tests run.
const THURSDAY = new Date(2026, 2, 5, 9, 0);

describe("formatTime", () => {
  it.each([
    ["08:00", "8:00 AM"],
    ["12:30", "12:30 PM"],
    ["13:00", "1:00 PM"],
    ["00:15", "12:15 AM"],
  ])("formats %s as %s", (input, expected) => {
    expect(formatTime(input)).toBe(expected);
  });
});

describe("toISODate", () => {
  it("uses the local calendar day with zero padding", () => {
    expect(toISODate(new Date(2026, 0, 7))).toBe("2026-01-07");
  });
});

describe("getAvailability", () => {
  const days = getAvailability("amara-okafor", THURSDAY);

  it("returns 10 days, starting tomorrow", () => {
    expect(days).toHaveLength(10);
    expect(days[0].date).toBe("2026-03-06"); // Friday
  });

  it("skips weekends", () => {
    const weekdays = days.map((d) => {
      const [y, m, day] = d.date.split("-").map(Number);
      return new Date(y, m - 1, day).getDay();
    });
    expect(weekdays).not.toContain(0);
    expect(weekdays).not.toContain(6);
    expect(days[1].date).toBe("2026-03-09"); // jumps from Friday to Monday
  });

  it("is deterministic: the same inputs always give the same slots", () => {
    expect(getAvailability("amara-okafor", THURSDAY)).toEqual(days);
  });

  it("gives different providers different schedules", () => {
    expect(getAvailability("marcus-bell", THURSDAY)).not.toEqual(days);
  });

  it("only offers times inside clinic hours, in order", () => {
    for (const day of days) {
      const times = day.slots.map((s) => s.time);
      expect(times).toEqual([...times].sort());
      times.forEach((t) => expect(t >= "08:00" && t <= "16:30").toBe(true));
    }
  });
});

describe("slotsForDay", () => {
  it("matches what getAvailability offered, so the server can verify a booking", () => {
    const day = getAvailability("noah-kim", THURSDAY).find((d) => d.slots.length > 0)!;
    expect(slotsForDay("noah-kim", day.date)).toEqual(day.slots);
  });

  it("has no slots on a weekend or for an invalid date", () => {
    expect(slotsForDay("noah-kim", "2026-03-07")).toEqual([]); // Saturday
    expect(slotsForDay("noah-kim", "not-a-date")).toEqual([]);
  });
});
