import { isHostedBy, matchPassport } from "./match";
import { inPlace, PLACES, placeByCode, placeName } from "./places";
import type { Level, Opportunity } from "./schema";

/** A page that lists awards for one question people ask, such as "master's scholarships in Sweden". */
export type AwardList = { slug: string; heading: string; awards: Opportunity[] } & (
  | { kind: "funding"; level: MainLevel }
  | { kind: "country"; level: MainLevel; code: string }
  | { kind: "nationality"; code: string }
);
export type MainLevel = Extract<Level, "bachelor" | "master" | "phd">;

export const LEVELS: { level: MainLevel; slug: string; label: string; noun: string }[] = [
  { level: "master", slug: "masters", label: "Master's", noun: "a master's" },
  { level: "phd", slug: "phd", label: "PhD", noun: "a PhD" },
  { level: "bachelor", slug: "bachelors", label: "Bachelor's", noun: "a bachelor's" },
];

const MIN_COUNTRY = 3;
const MIN_NATIONALITY = 9;
/** Where two countries would get almost the same list, the one that sends more students abroad keeps the page. */
const FIRST = "IN BD PK NP LK VN ID PH NG KE GH ET EG MA UG CM".split(" ");

/** The next few after one item, going round to the start, so every page in a group is linked equally often. */
export function after<T>(list: T[], item: T, count: number) {
  const at = list.indexOf(item);
  return [...list.slice(at + 1), ...list.slice(0, Math.max(0, at))].slice(0, count);
}

/** 1 when two lists hold the same awards, 0 when they share none. */
export function overlap(a: Opportunity[], b: Opportunity[]) {
  const ids = new Set(b.map((o) => o.id));
  const shared = a.filter((o) => ids.has(o.id)).length;
  return shared / (a.length + b.length - shared || 1);
}

/** Awards kept for certain countries that take this passport. Those open to everyone would be the same for all. */
export const reservedFor = (all: Opportunity[], code: string) =>
  all.filter((o) => o.eligibility.mode !== "open" && matchPassport(o, code, placeName(code)).verdict === "yes");

/** Pages that would nearly repeat another one are left out: search engines treat those as filler. */
export function buildLists(opportunities: Opportunity[]): AwardList[] {
  const active = opportunities.filter((o) => o.status === "active");
  const lists: AwardList[] = LEVELS.map(({ level, slug, label }) => ({
    kind: "funding", level, slug: `fully-funded-${slug}`, heading: `Fully funded ${label === "PhD" ? label : label.toLowerCase()} scholarships`,
    awards: active.filter((o) => o.funding === "full" && o.levels.includes(level)),
  }));

  for (const { code, slug: place } of PLACES) {
    const made: Opportunity[][] = [];
    for (const { level, slug, label } of LEVELS) {
      const awards = active.filter((o) => o.hosts !== "ANY" && isHostedBy(o, code) && o.levels.includes(level));
      if (awards.length < MIN_COUNTRY || made.some((other) => overlap(awards, other) >= 0.75)) continue;
      made.push(awards);
      lists.push({ kind: "country", level, code, slug: `${slug}-in-${place}`, heading: `${label} scholarships in ${inPlace(code)}`, awards });
    }
  }

  const priority = (code: string) => (FIRST.includes(code) ? FIRST.indexOf(code) : FIRST.length);
  const made: Opportunity[][] = [];
  const nationalities = PLACES.map(({ code }) => ({ code, awards: reservedFor(active, code) }))
    .filter(({ awards }) => awards.length >= MIN_NATIONALITY)
    .sort((a, b) => priority(a.code) - priority(b.code) || b.awards.length - a.awards.length);
  for (const { code, awards } of nationalities) {
    if (made.some((other) => overlap(awards, other) >= 0.85)) continue;
    made.push(awards);
    lists.push({ kind: "nationality", code, slug: `for-students-from-${placeByCode(code)!.slug}`, heading: `Scholarships for students from ${inPlace(code)}`, awards });
  }
  return lists;
}
