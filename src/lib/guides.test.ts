import fs from "node:fs";
import { describe, expect, it, vi } from "vitest";
import rules from "../../knowledge/guide/no-ielts.json";
import { Source } from "./schema";

vi.mock("server-only", () => ({}));
const { opportunityById } = await import("./data");
const { GUIDES } = await import("./guides");

describe("guides", () => {
  it("has a page for every guide in the list", () => {
    for (const g of GUIDES) expect(fs.existsSync(`src/app/guides/${g.id}/page.tsx`), g.id).toBe(true);
  });
  it("backs every language rule with a source and awards that exist", () => {
    for (const r of rules.rules) {
      expect(r.sources.length, r.id).toBeGreaterThan(0);
      for (const s of r.sources) expect(Source.safeParse(s).success, s.url).toBe(true);
      for (const id of r.awards) expect(opportunityById(id), id).toBeTruthy();
    }
  });
});
