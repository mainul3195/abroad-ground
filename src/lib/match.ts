import { HIGH_INCOME, REGION_LABEL, REGION_MEMBERS } from "./regions";
import type { Level, Opportunity, Region } from "./schema";
import { isPaused } from "./visa-pauses";

/** yes = the published rules include you; check = we could not settle it; no = the rules exclude you. */
export type Verdict = "yes" | "check" | "no";
export type Match = { verdict: Verdict; reason: string };

const inRegion = (region: Region, code: string) => REGION_MEMBERS[region]?.has(code) ?? null;

/** The award's own rules first, then whether the only possible hosts are giving student visas to this nationality. */
export function matchPassport(o: Opportunity, passport: string, name: string): Match {
  const match = matchRules(o, passport, name);
  if (match.verdict === "no" || o.hosts === "ANY" || !o.hosts.every((host) => isPaused(host, passport))) return match;
  const hosts = o.hosts.map((h) => (h === "GB" ? "The UK" : "The US")).join(" and ");
  return { verdict: "check", reason: `${hosts} has paused new student visas for citizens of ${name}. Read the visa rule before you apply.` };
}

export function matchRules(o: Opportunity, passport: string, name: string): Match {
  const e = o.eligibility;

  if (e.exclude.includes(passport)) return { verdict: "no", reason: `Citizens of ${name} cannot apply.` };
  for (const region of e.excludeRegions) {
    if (inRegion(region, passport)) {
      return { verdict: "no", reason: `Not open to citizens of ${REGION_LABEL[region]}.` };
    }
  }

  if (e.mode === "open") {
    return { verdict: "yes", reason: `Open to your nationality.` };
  }

  if (e.mode === "listed") {
    if (e.countries.includes(passport)) return { verdict: "yes", reason: `${name} is on the published list.` };
    for (const region of e.regions) {
      const member = inRegion(region, passport);
      if (member) return { verdict: "yes", reason: `Open to citizens of ${REGION_LABEL[region]}.` };
      if (member === null) return { verdict: "check", reason: `Check whether ${name} counts under ${REGION_LABEL[region]}.` };
    }
    return { verdict: "no", reason: `${name} is not on the published list.` };
  }

  if (e.countries.includes(passport)) return { verdict: "yes", reason: `Our sources name ${name} as eligible.` };
  if (e.regions.includes("DEVELOPING") && HIGH_INCOME.has(passport)) {
    return { verdict: "no", reason: "Meant for citizens of developing countries." };
  }
  for (const region of e.regions) {
    if (inRegion(region, passport)) return { verdict: "yes", reason: `Open to citizens of ${REGION_LABEL[region]}.` };
  }
  return { verdict: "check", reason: "Limited to certain countries. Check that yours is included." };
}

export type Filters = {
  from: string | null;
  to: string[];
  levels: Level[];
  funding: Opportunity["funding"][];
  types: Opportunity["type"][];
  query: string;
  confirmedOnly: boolean;
  hideClosed: boolean;
};

export const hostsOf = (o: Opportunity) => (o.hosts === "ANY" ? null : o.hosts);

export const isHostedBy = (o: Opportunity, code: string) => o.hosts === "ANY" || o.hosts.includes(code);

/** Passing the last date means the round has closed, whatever the record says. */
export const isPast = (o: Opportunity, today: string) => !!o.deadline.date && o.deadline.date < today;

export function filterOpportunities(all: Opportunity[], f: Filters, nameOf: (code: string) => string, today: string | null = null) {
  const closed = (o: Opportunity) => !!today && isPast(o, today);
  const words = f.query.toLowerCase().split(/\s+/).filter(Boolean);
  const rank: Record<Verdict, number> = { yes: 0, check: 1, no: 2 };
  return all
    .filter((o) => o.status === "active")
    .filter((o) => !(f.hideClosed && closed(o)))
    .filter((o) => !f.to.length || f.to.some((code) => isHostedBy(o, code)))
    .filter((o) => !f.levels.length || f.levels.some((l) => o.levels.includes(l)))
    .filter((o) => !f.funding.length || f.funding.includes(o.funding))
    .filter((o) => !f.types.length || f.types.includes(o.type))
    .filter((o) => {
      if (!words.length) return true;
      const hay = [o.name, o.provider, o.summary, ...o.fields, ...(hostsOf(o) ?? []).map(nameOf)].join(" ").toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .map((o) => ({ opportunity: o, match: f.from ? matchPassport(o, f.from, nameOf(f.from)) : null }))
    .filter(({ match }) => !match || (match.verdict !== "no" && !(f.confirmedOnly && match.verdict === "check")))
    .sort(
      (a, b) =>
        (a.match ? rank[a.match.verdict] : 0) - (b.match ? rank[b.match.verdict] : 0) ||
        Number(closed(a.opportunity)) - Number(closed(b.opportunity)) ||
        (a.opportunity.deadline.date ?? "9999").localeCompare(b.opportunity.deadline.date ?? "9999") ||
        a.opportunity.name.localeCompare(b.opportunity.name),
    );
}

/** Opportunities per host country that this passport can use or should check. Global ones are left out. */
export function countByHost(all: Opportunity[], from: string | null, nameOf: (code: string) => string) {
  const counts: Record<string, number> = {};
  for (const o of all) {
    const hosts = hostsOf(o);
    if (!hosts || o.status !== "active") continue;
    if (from && matchPassport(o, from, nameOf(from)).verdict === "no") continue;
    for (const h of hosts) counts[h] = (counts[h] ?? 0) + 1;
  }
  return counts;
}

/** Awards someone reading about this one could also apply for: same level, not closed, nearest in place and funding. */
export function similarTo(o: Opportunity, all: Opportunity[], today: string | null, most = 4) {
  const hosts = hostsOf(o) ?? [];
  const score = (x: Opportunity) =>
    3 * Number(!!hostsOf(x)?.some((h) => hosts.includes(h))) + Number(x.funding === o.funding) + Number(x.fields.some((f) => o.fields.includes(f))) + Number(x.eligibility.mode === o.eligibility.mode);
  return all
    .filter((x) => x.id !== o.id && x.status === "active" && x.levels.some((l) => o.levels.includes(l)) && !(today && isPast(x, today)))
    .sort((a, b) => score(b) - score(a) || (a.deadline.date ?? "9999").localeCompare(b.deadline.date ?? "9999") || a.name.localeCompare(b.name))
    .slice(0, most);
}
