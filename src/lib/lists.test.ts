import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { opportunities } from "./data";
import { after, buildLists, overlap } from "./lists";

const lists = buildLists(opportunities);

describe("award list pages", () => {
  it("gives every page its own address", () => expect(new Set(lists.map((l) => l.slug)).size).toBe(lists.length));
  it("never makes a page with fewer than three awards", () => expect(Math.min(...lists.map((l) => l.awards.length))).toBeGreaterThanOrEqual(3));
  it("leaves out near copies", () => {
    const same = lists.flatMap((a, i) => lists.slice(i + 1).filter((b) => a.kind === b.kind && (a.kind !== "country" || (b.kind === "country" && a.code === b.code)) && overlap(a.awards, b.awards) >= 0.85).map((b) => `${a.slug} and ${b.slug}`));
    expect(same).toEqual([]);
  });
  it("lists only what the page promises", () => {
    for (const l of lists) for (const o of l.awards) {
      if (l.kind === "country" || l.kind === "funding") expect(o.levels).toContain(l.level);
      if (l.kind === "funding") expect(o.funding).toBe("full");
      if (l.kind === "country") expect(o.hosts).toContain(l.code);
    }
  });
});

describe("after", () => {
  it("goes round and never repeats the item itself", () => {
    expect(after(["a", "b", "c", "d"], "c", 2)).toEqual(["d", "a"]);
    expect(after(["a", "b"], "a", 9)).toEqual(["b"]);
  });
});
