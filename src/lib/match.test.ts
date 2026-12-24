import { describe, expect, it } from "vitest";
import { countByHost, filterOpportunities, isPast, matchPassport, type Filters } from "./match";
import { PLACES, placeByCode, placeName } from "./places";
import { Opportunity } from "./schema";
import { REGION_MEMBERS } from "./regions";
import { VISA_PAUSES } from "./visa-pauses";

const make = (eligibility: object, extra: object = {}) =>
  Opportunity.parse({
    id: "x", name: "X", provider: "P", type: "government", hosts: ["NZ"], levels: ["master"], funding: "full", covers: [],
    eligibility, deadline: { status: "varies", text: "t" }, url: "https://example.org", summary: "s",
    sources: [{ url: "https://example.org", title: "t", kind: "official", checked: "2026-12-24" }], ...extra,
  });
const verdict = (e: object, code: string) => matchPassport(make(e), code, placeName(code)).verdict;
const none: Filters = { from: null, to: [], levels: [], funding: [], types: [], query: "", confirmedOnly: false, hideClosed: false };

describe("student visa pauses", () => {
  const award = (hosts: string[] | "ANY", code: string, e: object = { mode: "open" }) => matchPassport(make(e, { hosts }), code, placeName(code));
  it("warns when every host has stopped giving visas to a nationality", () => {
    expect(award(["US"], "NG")).toMatchObject({ verdict: "check", reason: expect.stringContaining("paused new student visas") });
    expect(award(["GB"], "CM").verdict).toBe("check");
  });
  it("leaves other nationalities, other hosts and the award's own refusals alone", () => {
    expect(award(["GB"], "NG").verdict).toBe("yes");
    expect(award(["US", "DE"], "NG").verdict).toBe("yes");
    expect(award("ANY", "NG").verdict).toBe("yes");
    expect(award(["US"], "TM").verdict).toBe("yes");
    expect(award(["US"], "NG", { mode: "open", exclude: ["NG"] }).verdict).toBe("no");
  });
  it("only names places we know", () => {
    for (const p of VISA_PAUSES) for (const code of p.countries) expect(placeByCode(code), code).toBeDefined();
    expect(VISA_PAUSES.map((p) => new Set(p.countries).size)).toEqual([39, 4]);
  });
});

describe("matchPassport", () => {
  it("accepts anyone when open, except exclusions", () => {
    expect(verdict({ mode: "open" }, "BD")).toBe("yes");
    expect(verdict({ mode: "open", exclude: ["GB"] }, "GB")).toBe("no");
  });
  it("applies region exclusions", () => {
    const e = { mode: "open", excludeRegions: ["EEA"], exclude: ["CH"] };
    expect(verdict(e, "NO")).toBe("no");
    expect(verdict(e, "FR")).toBe("no");
    expect(verdict(e, "CH")).toBe("no");
    expect(verdict(e, "KE")).toBe("yes");
  });
  it("is strict about published lists", () => {
    expect(verdict({ mode: "listed", countries: ["NP"] }, "NP")).toBe("yes");
    expect(verdict({ mode: "listed", countries: ["NP"] }, "BD")).toBe("no");
  });
  it("never says yes when a list is unconfirmed", () => {
    expect(verdict({ mode: "check" }, "BD")).toBe("check");
    expect(verdict({ mode: "check", regions: ["DEVELOPING"] }, "BD")).toBe("check");
    expect(verdict({ mode: "check", regions: ["DEVELOPING"] }, "DE")).toBe("no");
  });
  it("accepts known members of a named region in an unconfirmed list", () => {
    expect(verdict({ mode: "check", regions: ["ASEAN", "COMMONWEALTH"] }, "BD")).toBe("yes");
    expect(verdict({ mode: "check", regions: ["ASEAN", "COMMONWEALTH"] }, "BR")).toBe("check");
  });
});

describe("filterOpportunities", () => {
  const nz = make({ mode: "listed", countries: ["NP"] }, { id: "nz" });
  const any = make({ mode: "check" }, { id: "any", hosts: "ANY", levels: ["phd"] });
  const all = [nz, any];
  const ids = (f: Partial<Filters>) => filterOpportunities(all, { ...none, ...f }, placeName).map((r) => r.opportunity.id).sort();

  it("hides what a passport cannot use", () => {
    expect(ids({ from: "BD" })).toEqual(["any"]);
    expect(ids({ from: "NP" })).toEqual(["any", "nz"]);
  });
  it("keeps multi-country opportunities for any destination", () => {
    expect(ids({ to: ["FR"] })).toEqual(["any"]);
    expect(ids({ to: ["FR", "NZ"] })).toEqual(["any", "nz"]);
  });
  it("filters by level, text and confirmed matches", () => {
    expect(ids({ levels: ["phd"] })).toEqual(["any"]);
    expect(ids({ query: "new zealand" })).toEqual(["nz"]);
    expect(ids({ from: "NP", confirmedOnly: true })).toEqual(["nz"]);
  });
  it("puts closed rounds last, or hides them", () => {
    const date = (id: string, day: string) => make({ mode: "open" }, { id, deadline: { status: "confirmed", text: "t", date: day } });
    const rows = [date("past", "2026-10-01"), date("next", "2027-02-01")];
    const order = (f: Partial<Filters>) => filterOpportunities(rows, { ...none, ...f }, placeName, "2026-12-24").map((r) => r.opportunity.id);
    expect(order({})).toEqual(["next", "past"]);
    expect(order({ hideClosed: true })).toEqual(["next"]);
  });
  it("counts by host and skips global ones", () => {
    expect(countByHost(all, "BD", placeName)).toEqual({});
    expect(countByHost(all, "NP", placeName)).toEqual({ NZ: 1 });
  });
  it("knows when a dated round has closed", () => {
    const dated = make({ mode: "open" }, { deadline: { status: "confirmed", text: "t", date: "2027-01-06" } });
    expect(isPast(dated, "2027-01-06")).toBe(false);
    expect(isPast(dated, "2027-01-07")).toBe(true);
  });
});

describe("places", () => {
  it("has unique codes and slugs, and a name for each", () => {
    expect(new Set(PLACES.map((p) => p.code)).size).toBe(PLACES.length);
    expect(new Set(PLACES.map((p) => p.slug)).size).toBe(PLACES.length);
    expect(PLACES.filter((p) => p.name === p.code)).toEqual([]);
  });
  it("lists the right number of members", () => {
    expect(REGION_MEMBERS.EU!.size).toBe(27);
    expect(REGION_MEMBERS.COMMONWEALTH!.size).toBe(56);
    expect(REGION_MEMBERS.OIC!.size).toBe(57);
    expect(REGION_MEMBERS.ASEAN!.size).toBe(11);
  });
  it("covers every region member", () => {
    for (const members of Object.values(REGION_MEMBERS)) for (const c of members!) expect(placeByCode(c), c).toBeDefined();
  });
});
