import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { Climate, Comment, Country, Opportunity, Rankings, Scenes, University } from "../src/lib/schema";

const root = path.join(import.meta.dirname, "..", "knowledge");
let failures = 0;
const counts: Record<string, number> = {};
const ids = new Set<string>();
const links: [string, string][] = [];

function check(dir: string, schema: z.ZodType, many: boolean) {
  const folder = path.join(root, dir);
  for (const file of fs.readdirSync(folder).filter((f) => f.endsWith(".json"))) {
    const data = JSON.parse(fs.readFileSync(path.join(folder, file), "utf8"));
    for (const item of many ? data : [data]) {
      const result = schema.safeParse(item);
      const label = `${dir}/${file} ${item.id ?? item.code ?? ""}`;
      if (!result.success) {
        failures++;
        console.error(`✗ ${label}\n${z.prettifyError(result.error)}`);
      }
      const key = `${dir}:${item.id ?? item.code}`;
      if (ids.has(key)) {
        failures++;
        console.error(`✗ duplicate id ${label}`);
      }
      ids.add(key);
      if (item.universityId) links.push([label, item.universityId]);
      counts[dir] = (counts[dir] ?? 0) + 1;
    }
  }
}

check("countries", Country, false);
check("opportunities", Opportunity, true);
check("universities", University, true);
check("comments", Comment, true);
const rankings = Rankings.safeParse(JSON.parse(fs.readFileSync(path.join(root, "rankings.json"), "utf8")));
if (!rankings.success) {
  failures++;
  console.error(`✗ rankings.json\n${z.prettifyError(rankings.error)}`);
} else {
  const copied = new Set(rankings.data.sources.filter((s) => s.table).map((s) => s.id));
  for (const [id, ranks] of Object.entries(rankings.data.ranks)) {
    links.push(["rankings.json", id]);
    for (const source of Object.keys(ranks) as (keyof typeof ranks)[]) {
      if (copied.has(source)) continue;
      failures++;
      console.error(`✗ rankings.json ${id} copies ${source}, which does not allow it`);
    }
  }
  counts.rankings = Object.keys(rankings.data.ranks).length;
}
const read = (file: string) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
const climates = z.record(z.string(), Climate).safeParse(read("climate.json")), scenes = Scenes.safeParse(read("scenes.json"));
for (const [file, result] of [["climate.json", climates], ["scenes.json", scenes]] as const) {
  if (result.success) continue;
  failures++;
  console.error(`✗ ${file}\n${z.prettifyError(result.error)}`);
}
if (climates.success && scenes.success) {
  const cities = new Set(fs.readdirSync(path.join(root, "universities")).filter((f) => f.endsWith(".json")).flatMap((f) => read(`universities/${f}`) as University[]).map((u) => `${u.country}/${u.city}`));
  const problems = [
    ...[...cities].filter((c) => !climates.data[c] || !scenes.data.lands[c]).map((c) => `${c} has no weather or land`),
    ...scenes.data.special.flatMap((s) => s.cities).filter((c) => !cities.has(c)).map((c) => `scenes.json names a city without a university: ${c}`),
    ...Object.entries(climates.data).filter(([, c]) => c.hi.some((h, i) => h < c.lo[i])).map(([c]) => `${c} has a high below its low`),
  ];
  failures += problems.length;
  for (const p of problems) console.error(`✗ ${p}`);
  counts.climates = Object.keys(climates.data).length;
}
for (const [label, id] of links) {
  if (!ids.has(`universities:${id}`)) {
    failures++;
    console.error(`✗ ${label} points to an unknown university: ${id}`);
  }
}
console.log(counts, failures ? `${failures} problem(s)` : "all valid");
process.exit(failures ? 1 : 0);
