import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { awardAnswer, countryAnswer, nextToClose, universityAnswer } from "./answers";
import { countryFacts, opportunities, universities } from "./data";
import { matchPassport } from "./match";
import { placeName, PLACES } from "./places";

const TODAY = "2026-12-25";
const byId = (id: string) => opportunities.find((o) => o.id === id)!;

describe("short answers", () => {
  it("are clean sentences for every page", () => {
    const all = [
      ...opportunities.map((o) => awardAnswer(o, TODAY)),
      ...PLACES.map((p) => countryAnswer(p.code, countryFacts.get(p.code), [], 0)).filter(Boolean),
      ...universities.map((u) => universityAnswer(u, [])),
    ];
    for (const text of all) {
      expect(text).toMatch(/\.$/);
      expect(text, text).not.toMatch(/undefined|null|NaN| {2}|\.\.| \./);
    }
  });
  it("never say any nationality when one is refused", () => {
    for (const o of opportunities.filter((x) => awardAnswer(x, TODAY).includes("any nationality")))
      for (const p of PLACES) expect(matchPassport(o, p.code, placeName(p.code)).verdict, `${o.id} ${p.code}`).toBe("yes");
  });
  it("do not present an estimated or past date as the deadline", () => {
    for (const o of opportunities) {
      const says = awardAnswer(o, TODAY).includes("The deadline is");
      if (says) expect(o.deadline.status === "confirmed" && o.deadline.date! >= TODAY, o.id).toBe(true);
    }
    expect(awardAnswer(byId("nanyang-president"), "2027-01-01")).toContain("closed on 31 December 2026");
  });
  it("name the soonest confirmed deadline first", () => {
    expect(nextToClose(opportunities, TODAY)).toMatch(/^Next confirmed deadlines: [^;]+31 December 2026/);
    expect(nextToClose([], TODAY)).toBeNull();
  });
});
