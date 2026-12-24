import "server-only";
import fs from "node:fs";
import path from "node:path";
import { Comment, Country, Opportunity, Rankings, University } from "./schema";

const root = path.join(process.cwd(), "knowledge");

function load<T>(dir: string, parse: (value: unknown) => T): T[] {
  return fs
    .readdirSync(path.join(root, dir))
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(root, dir, f), "utf8")) as unknown[] | unknown)
    .map(parse);
}

export const opportunities = load("opportunities", (v) => Opportunity.parse(v)).sort((a, b) => a.name.localeCompare(b.name));
export const countryFacts = new Map(load("countries", (v) => Country.parse(v)).map((c) => [c.code, c]));
export const universities = load("universities", (v) => University.parse(v)).sort((a, b) => a.name.localeCompare(b.name));
export const comments = load("comments", (v) => Comment.parse(v));

export const rankings = Rankings.parse(JSON.parse(fs.readFileSync(path.join(root, "rankings.json"), "utf8")));

const hosting = new Set(opportunities.flatMap((o) => (o.hosts === "ANY" ? [] : o.hosts)));
const studied = new Set(universities.map((u) => u.country));
/** Whether we know anything of our own about a country. Pages without it stay out of search results. */
export const hasContent = (code: string) => countryFacts.has(code) || hosting.has(code) || studied.has(code);

export const opportunityById = (id: string) => opportunities.find((o) => o.id === id);

export type Rates = { base: string; date: string; source: string; rates: Record<string, number> };
export const rates: Rates = JSON.parse(fs.readFileSync(path.join(root, "rates.json"), "utf8"));
