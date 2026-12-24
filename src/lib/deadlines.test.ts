import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { opportunities } from "./data";
import { closingIn, deadlineMonths, fromNow, yearOf } from "./deadlines";

const today = "2026-12-25";
describe("deadline months", () => {
  it("moves a month that has passed to next year", () => {
    expect(yearOf(12, today)).toBe(2026);
    expect(yearOf(1, today)).toBe(2027);
    expect(fromNow(today).map((m) => m.slug).slice(0, 2)).toEqual(["december", "january"]);
  });
  it("lists every coming deadline of the next year once, and none that has closed", () => {
    const listed = deadlineMonths.flatMap((m) => closingIn(opportunities, m.month, today));
    const due = opportunities.filter((o) => o.status === "active" && o.deadline.date && o.deadline.date >= today && o.deadline.date < "2027-12-01");
    expect(new Set(listed).size).toBe(listed.length);
    expect(listed.map((o) => o.id).sort()).toEqual(due.map((o) => o.id).sort());
  });
});
