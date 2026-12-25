import { describe, expect, it } from "vitest";
import { cleanApplications, hasProfessor, inOrder, newApplication, nextSteps, webAddress, withProfessor } from "./tracker";

const app = (part: object) => newApplication({ name: "Oulu", ...part });

describe("application tracker", () => {
  it("survives damaged storage and drops unknown values", () => {
    for (const bad of [null, "x", 5, {}, [null, 3, {}, { id: "a" }]]) expect(cleanApplications(bad)).toEqual([]);
    const [a] = cleanApplications([{ id: "1", name: "X", status: "Maybe", deadline: "soon", page: "https://evil.example/", docs: [{ name: "CV", state: "Lost" }], professors: "no" }]);
    expect(a).toMatchObject({ status: "Shortlisted", deadline: "", page: "", docs: [{ name: "CV", state: "To do" }], professors: [] });
  });
  it("keeps a full application unchanged", () => {
    const a = app({ deadline: "2027-01-15", page: "/university/university-of-oulu/", professors: [{ name: "A", email: "a@b.fi", state: "Emailed", date: "2026-12-01", note: "x" }] });
    expect(cleanApplications(JSON.parse(JSON.stringify([a, a])))).toEqual([a]);
  });
  it("links only to web addresses", () => {
    expect(webAddress(" https://apply.example/x ")).toBe("https://apply.example/x");
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "apply here"]) expect(webAddress(bad)).toBe("");
  });
  it("puts a professor under the right university, once", () => {
    const one = withProfessor([app({})], "oulu ", "Ada");
    expect(one).toHaveLength(1);
    expect(withProfessor(one, "Oulu", "ada")).toBe(one);
    expect(withProfessor(one, "Turku", "Ada")).toHaveLength(2);
    expect(hasProfessor(one, "OULU", "ADA")).toBe(true);
  });
  it("sorts by deadline with closed applications last", () => {
    const list = [app({ name: "no date" }), app({ name: "closed", status: "Withdrawn", deadline: "2026-01-01" }), app({ name: "late", deadline: "2027-03-01" }), app({ name: "soon", deadline: "2027-01-01" })];
    expect(inOrder(list).map((a) => a.name)).toEqual(["soon", "late", "no date", "closed"]);
  });
  it("says what to do next", () => {
    const prof = (state: string, date = "") => ({ name: "Ada", email: "", state, date, note: "" });
    const texts = (part: object) => nextSteps([app(part)], "2026-12-26").map((s) => s.text);
    expect(texts({ deadline: "2027-01-05", docs: [{ name: "CV", state: "In progress" }] })).toEqual(["Oulu closes in 10 days, 1 document not ready"]);
    expect(texts({ deadline: "2026-12-26", docs: [{ name: "CV", state: "Ready" }] })).toEqual(["Oulu closes today. Everything is ready to submit"]);
    expect(texts({ deadline: "2026-12-20" })[0]).toMatch(/has passed/);
    expect(texts({ status: "Submitted", professors: [prof("Emailed", "2026-12-17")] })).toEqual([]);
    expect(texts({ status: "Submitted", professors: [prof("Emailed", "2026-12-16")] })[0]).toMatch(/not replied for 10 days/);
    expect(texts({ status: "Withdrawn", deadline: "2026-12-27", professors: [prof("Replied")] })).toEqual([]);
  });
});
