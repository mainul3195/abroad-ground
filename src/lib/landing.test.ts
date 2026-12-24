import { describe, expect, it } from "vitest";
import { awardIn, isList, mayLand, ONWARD, restUntil } from "./landing";

const NOW = Date.parse("2026-12-25T12:00:00Z");

describe("landing card", () => {
  it("waits for three results and a return to a list", () => {
    expect(mayLand("/find/", 2, null, NOW)).toBe(false);
    expect(mayLand("/find/", 3, null, NOW)).toBe(true);
    expect(mayLand("/country/sweden", 5, null, NOW)).toBe(true);
  });
  it("never appears while someone reads an award, a guide or the homepage", () => {
    for (const path of ["/opportunity/mext/", "/guides/", "/", "/professors/", "/finder"]) expect(mayLand(path, 9, null, NOW), path).toBe(false);
  });
  it("stays quiet for 30 days, and for good after someone supports us", () => {
    const rest = restUntil(NOW);
    expect(mayLand("/find/", 9, rest, NOW + 29 * 86_400_000)).toBe(false);
    expect(mayLand("/find/", 9, rest, NOW + 31 * 86_400_000)).toBe(true);
    expect(mayLand("/find/", 9, "never", NOW + 9e12)).toBe(false);
  });
  it("reads the award from the address", () => {
    expect(awardIn("/opportunity/lund-global/")).toBe("lund-global");
    expect(awardIn("/find/")).toBeNull();
    expect(isList("/scholarships/masters-in-sweden/")).toBe(true);
  });
  it("has no negative button text", () => {
    for (const text of ONWARD) expect(text).not.toMatch(/\b(no|not|later|never|skip|don't)\b/i);
  });
});
