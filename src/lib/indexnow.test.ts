import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { changed, KEY, pages } from "../../scripts/indexnow.mjs";

const xml = (rows: [string, string][]) => rows.map(([u, d]) => `<url>\n<loc>${u}</loc>\n<lastmod>${d}</lastmod>\n</url>`).join("\n");

describe("IndexNow", () => {
  it("sends only new pages and pages with a new date", () => {
    const before = pages(xml([["a", "2026-12-24"], ["b", "2026-12-24"], ["gone", "2026-12-24"]]));
    const now = pages(xml([["a", "2026-12-24"], ["b", "2026-12-25"], ["c", "2026-12-25"]]));
    expect(changed(before, now)).toEqual(["b", "c"]);
    expect(changed(new Map(), now)).toHaveLength(3);
  });
  it("publishes the key it uses", () => {
    expect(readFileSync(`public/${KEY}.txt`, "utf8")).toBe(KEY);
  });
});
