import { expect, it } from "vitest";
import { rankedIds, rankValue } from "./rankings";

it("reads ties, bands and open-ended ranks", () => {
  expect(["=22", "101-150", "1401+", "7"].map(rankValue)).toEqual([22, 101, 1401, 7]);
});

it("orders by number, not by text, and leaves out unranked universities", () => {
  const ranks = { a: { qs: "101-150" }, b: { qs: "=22" }, c: { arwu: "1" }, d: { qs: "1401+" }, e: { qs: "9" } };
  expect(rankedIds(ranks, "qs")).toEqual(["e", "b", "a", "d"]);
});
