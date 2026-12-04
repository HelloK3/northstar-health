import { describe, expect, it } from "vitest";
import { providers } from "@/data/providers";
import { countActiveFilters, parseFilters, searchProviders, type ProviderFilters } from "./search";

/*
 * Unit tests check one function at a time: given this input, expect that output.
 * They run in milliseconds, so they can run on every save.
 */

const none: ProviderFilters = parseFilters({});
const ids = (f: Partial<ProviderFilters>) => searchProviders({ ...none, ...f }).map((p) => p.id);

describe("parseFilters", () => {
  it("returns safe defaults for an empty URL", () => {
    expect(none).toEqual({
      q: "",
      specialty: "",
      location: "",
      language: "",
      newPatients: false,
      telehealth: false,
      sort: "relevance",
    });
  });

  it("reads values, trims text and treats '1' as true", () => {
    const f = parseFilters({ q: "  knee ", specialty: "orthopedics", telehealth: "1", newPatients: "yes" });
    expect(f.q).toBe("knee");
    expect(f.specialty).toBe("orthopedics");
    expect(f.telehealth).toBe(true);
    expect(f.newPatients).toBe(false);
  });

  it("ignores an unknown sort and uses only the first of repeated params", () => {
    expect(parseFilters({ sort: "price" }).sort).toBe("relevance");
    expect(parseFilters({ specialty: ["cardiology", "pediatrics"] }).specialty).toBe("cardiology");
  });

  it("caps very long search text", () => {
    expect(parseFilters({ q: "a".repeat(200) }).q).toHaveLength(80);
  });
});

describe("searchProviders", () => {
  it("returns every provider when no filters are set", () => {
    expect(ids({})).toHaveLength(providers.length);
  });

  it("combines filters (AND, not OR)", () => {
    expect(ids({ specialty: "cardiology" })).toEqual(expect.arrayContaining(["priya-raman", "marcus-bell"]));
    expect(ids({ specialty: "cardiology", telehealth: true })).toEqual(["priya-raman"]);
  });

  it("matches common conditions to the right specialty", () => {
    expect(ids({ q: "knee pain" })).toEqual(expect.arrayContaining(["erik-lindqvist", "grace-adeyemi"]));
    expect(ids({ q: "knee pain" }).every((id) => providers.find((p) => p.id === id)?.specialty === "orthopedics")).toBe(true);
  });

  it("finds providers by name, ignoring case", () => {
    expect(ids({ q: "CHEN" })[0]).toBe("mei-lin-chen");
  });

  it("filters by location and language", () => {
    const results = searchProviders({ ...none, location: "lakeside-clinic", language: "Spanish" });
    expect(results.map((p) => p.id)).toEqual(["daniel-reyes"]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(ids({ q: "zzzz" })).toEqual([]);
  });

  it("sorts by last name and by rating", () => {
    const byName = searchProviders({ ...none, sort: "name" }).map((p) => p.lastName);
    expect(byName).toEqual([...byName].sort((a, b) => a.localeCompare(b)));

    const byRating = searchProviders({ ...none, sort: "rating" }).map((p) => p.rating);
    expect(byRating).toEqual([...byRating].sort((a, b) => b - a));
  });

  it("lists providers accepting new patients first in 'best match'", () => {
    const results = searchProviders(none);
    const firstNotAccepting = results.findIndex((p) => !p.acceptingNewPatients);
    expect(results.slice(firstNotAccepting).every((p) => !p.acceptingNewPatients)).toBe(true);
  });
});

describe("countActiveFilters", () => {
  it("counts filters but not search text or sort", () => {
    expect(countActiveFilters({ ...none, q: "heart", sort: "rating" })).toBe(0);
    expect(countActiveFilters({ ...none, specialty: "cardiology", telehealth: true })).toBe(2);
  });
});
