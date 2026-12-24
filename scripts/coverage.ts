import fs from "node:fs";
import path from "node:path";
import type { Comment, Country, Opportunity } from "../src/lib/schema";

const root = path.join(import.meta.dirname, "..", "knowledge");
const load = <T,>(dir: string): T[] =>
  fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".json"))
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(root, dir, f), "utf8")));

const TIER1 = "US CA AU NZ GB DE NL BE FR DK FI SE NO JP KR CN MY SG HK SA TR EG OM BN KW CH IT AT IE TW HU".split(" ");
const countries = new Map(load<Country>("countries").map((c) => [c.code, c]));
const opportunities = load<Opportunity>("opportunities");
const comments = load<Comment>("comments");

for (const code of TIER1) {
  const opps = opportunities.filter((o) => o.hosts !== "ANY" && o.hosts.includes(code)).length;
  const said = comments.filter((c) => c.country === code).length;
  const c = countries.get(code);
  console.log(`${code}  facts:${c ? "yes" : "NO "}  opportunities:${opps}  comments:${said}  gaps:${c ? c.gaps.length : "-"}`);
}
const officialOnly = opportunities.filter((o) => o.sources.some((s) => s.kind === "official")).length;
console.log(`\nTier 1 facts ${TIER1.filter((c) => countries.has(c)).length}/${TIER1.length}; opportunities ${opportunities.length}, ${officialOnly} with an official source; comments ${comments.length}`);
