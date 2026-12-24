import { describe, expect, it } from "vitest";
import { emailSearch, keywords, rankMatches, scoreAuthors, type Author, type Work } from "./professors";

const SE = { id: "https://openalex.org/I1", display_name: "Lund University", country_code: "SE" };
const GB = { id: "https://openalex.org/I2", display_name: "Oxford", country_code: "GB" };
const by = (id: string, author_position: string, at = SE) => ({ author_position, author: { id, display_name: id }, institutions: [at] });
const work = (title: string, authorships: Work["authorships"]): Work => ({ id: title, title, doi: null, publication_year: 2026, authorships });
const author = (id: string, h_index: number, at = SE): Author => ({ id, display_name: id, orcid: null, works_count: 10, summary_stats: { h_index }, last_known_institutions: [at], topics: null });
const sweden = { countries: ["SE"] };

describe("keywords", () => {
  it("keeps the words that carry meaning, once each", () => {
    expect(keywords("Deep learning for the recognition of Bangla: a deep approach")).toEqual(["deep", "learning", "recognition", "bangla"]);
  });
  it("removes characters that would break the filter", () => expect(keywords("CO2, NOx|SOx: (urban)")).toEqual(["co2", "nox", "sox", "urban"]));
  it("reads other scripts", () => expect(keywords("বাংলা ভাষা").length).toBeGreaterThan(0));
});

describe("ranking people", () => {
  it("puts the group leader above the student on the same paper", () => {
    const people = scoreAuthors([work("p", [by("student", "first"), by("lead", "last")])], sweden);
    expect(rankMatches(people, [author("student", 2), author("lead", 30)], sweden).map((m) => m.name)).toEqual(["lead", "student"]);
  });
  it("leaves out co-authors elsewhere and people who have moved away", () => {
    const people = scoreAuthors([work("p", [by("abroad", "first", GB), by("moved", "middle"), by("stays", "last")])], sweden);
    expect(rankMatches(people, [author("abroad", 20, GB), author("moved", 20, GB), author("stays", 20)], sweden).map((m) => m.name)).toEqual(["stays"]);
  });
  it("can keep to one university", () => {
    const people = scoreAuthors([work("p", [by("a", "first", GB), by("b", "last")])], { countries: [], institution: "I2" });
    expect([...people.keys()]).toEqual(["a"]);
  });
  it("skips co-authors the index could not identify", () => {
    const unknown = { ...by("x", "last"), author: { id: null, display_name: "x" } };
    expect([...scoreAuthors([work("p", [unknown, by("a", "first")])], sweden).keys()]).toEqual(["a"]);
  });
  it("ignores papers by very large teams", () => {
    expect(scoreAuthors([work("p", Array.from({ length: 31 }, (_, i) => by(`${i}`, "middle")))], sweden).size).toBe(0);
  });
});

it("searches for the email on the university's own site", () => {
  expect(decodeURIComponent(emailSearch("Ada Berg", "Lund University", "https://www.lunduniversity.lu.se/"))).toContain('"Ada+Berg"+email+site:lu.se');
  expect(decodeURIComponent(emailSearch("Ada Berg", "Oxford", "https://www.ox.ac.uk/"))).toContain("site:ox.ac.uk");
});
