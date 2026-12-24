import { expect, it } from "vitest";
import { convert, formatConverted } from "./format";
import { toCalendar } from "./ics";
import { Opportunity } from "./schema";

const o = Opportunity.parse({
  id: "x", name: "Award, one; two", provider: "P", type: "government", hosts: ["NZ"], levels: ["master"], funding: "full", covers: [],
  eligibility: { mode: "open" }, deadline: { status: "estimated", text: "Line", date: "2026-12-31" }, url: "https://example.org", summary: "s",
  sources: [{ url: "https://example.org", title: "t", kind: "official", checked: "2026-12-24" }],
});

it("writes an all-day event that ends the next day, across a year boundary", () => {
  const text = toCalendar([o], new Date("2026-12-24T10:00:00Z"));
  expect(text).toContain("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101");
  expect(text.replace(/\r\n /g, "")).toContain("SUMMARY:Award\\, one\\; two deadline (not confirmed)");
  expect(text).toContain("DTSTAMP:20261224T100000Z");
  for (const line of text.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
});

it("converts between currencies and rounds the estimate", () => {
  const rates = { USD: 1, EUR: 0.8, BDT: 120 };
  expect(convert(80, "EUR", "BDT", rates)).toBe(12000);
  expect(convert(80, "EUR", "XXX", rates)).toBeNull();
  expect(formatConverted({ min: 1234, currency: "EUR", per: "month" }, "USD", rates)).toBe("about USD 1,500");
  expect(formatConverted({ min: 5, currency: "USD", per: "month" }, "USD", rates)).toBeNull();
});
