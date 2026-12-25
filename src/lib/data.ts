import "server-only";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { buildLists } from "./lists";
import { Climate, Comment, Country, Opportunity, Rankings, Scenes, University } from "./schema";

const root = path.join(process.cwd(), "knowledge");

function load<T>(dir: string, parse: (value: unknown) => T): T[] {
  return fs
    .readdirSync(path.join(root, dir))
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(root, dir, f), "utf8")) as unknown[] | unknown)
    .map(parse);
}

export const opportunities = load("opportunities", (v) => Opportunity.parse(v)).sort((a, b) => a.name.localeCompare(b.name));
/** For lists in the browser: without the long text that only an award's own page shows. */
export const listed: Opportunity[] = opportunities.map((o) => ({ ...o, requirements: [], documents: [], steps: [] }));
export const countryFacts = new Map(load("countries", (v) => Country.parse(v)).map((c) => [c.code, c]));
export const universities = load("universities", (v) => University.parse(v)).sort((a, b) => a.name.localeCompare(b.name));
export const comments = load("comments", (v) => Comment.parse(v));

export const rankings = Rankings.parse(JSON.parse(fs.readFileSync(path.join(root, "rankings.json"), "utf8")));

const climates = z.record(z.string(), Climate).parse(JSON.parse(fs.readFileSync(path.join(root, "climate.json"), "utf8")));
const scenes = Scenes.parse(JSON.parse(fs.readFileSync(path.join(root, "scenes.json"), "utf8")));
/** The average year where a university stands, and how to draw it. The validate script makes sure every city has both. */
export function weatherAt({ country, city }: University) {
  const key = `${country}/${city}`;
  return { climate: climates[key], land: scenes.lands[key], sight: scenes.special.find((s) => s.cities.includes(key)) };
}

const hosting = new Set(opportunities.flatMap((o) => (o.hosts === "ANY" ? [] : o.hosts)));
const studied = new Set(universities.map((u) => u.country));
/** Whether we know anything of our own about a country. Pages without it stay out of search results. */
export const hasContent = (code: string) => countryFacts.has(code) || hosting.has(code) || studied.has(code);

export const opportunityById = (id: string) => opportunities.find((o) => o.id === id);

const funded = new Set(opportunities.flatMap((o) => (o.universityId && o.status === "active" ? [o.universityId] : [])));
/** A university gets its own page once we know its fees or an award it offers. A ranking alone is not worth a page. */
export const hasPage = (u: University) => !!u.tuition || funded.has(u.id);

export const awardLists = buildLists(opportunities);
export const listBySlug = (slug: string) => awardLists.find((l) => l.slug === slug);

export type Rates = { base: string; date: string; source: string; rates: Record<string, number> };
export const rates: Rates = JSON.parse(fs.readFileSync(path.join(root, "rates.json"), "utf8"));
