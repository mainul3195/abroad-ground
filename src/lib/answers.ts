import { formatDate, formatMoney, isFree } from "./format";
import { hostsOf } from "./match";
import { inPlace, placeName } from "./places";
import { REGION_LABEL } from "./regions";
import type { Country, Level, Opportunity, University } from "./schema";

/**
 * One short paragraph per page that answers the question people arrive with. Search engines and AI chats quote
 * such text on its own, so each sentence must be true without the rest of the page. Built only from checked data.
 */
const or = new Intl.ListFormat("en-GB", { type: "disjunction" });
const and = new Intl.ListFormat("en-GB");
const STUDY: Record<Level, string> = { bachelor: "a bachelor's", master: "a master's", phd: "a PhD", research: "a research stay", short: "a short course" };
const MONEY: Record<Opportunity["funding"], string> = { full: "full funding", partial: "partial funding", tuition: "tuition funding", varies: "funding that depends on the host or course" };
const join = (...parts: (string | false | undefined | null)[]) => parts.filter(Boolean).join(" ");

function whoCanApply(o: Opportunity) {
  const { eligibility: e } = o;
  if (e.mode === "check" || (e.mode === "listed" && e.regions.length)) return "Only certain nationalities can apply.";
  if (e.mode === "listed") return `Citizens of ${e.countries.length === 1 ? inPlace(e.countries[0]) : `${e.countries.length} listed countries`} can apply.`;
  const barred = [...e.excludeRegions.map((r) => REGION_LABEL[r]), ...e.exclude.map(inPlace)];
  const hosts = hostsOf(o) ?? [];
  if (!e.excludeRegions.length && e.exclude.length && e.exclude.every((c) => hosts.includes(c))) return "It is for international students.";
  if (barred.length > 3) return "Most nationalities can apply, with some exceptions.";
  if (barred.length) return `Citizens of ${or.format(barred)} cannot apply.`;
  // A note means there is more to say than nationality. The page shows it in full.
  return e.note ? null : "Students of any nationality can apply.";
}

function whenItCloses({ deadline: { status, date } }: Opportunity, today: string | null) {
  const past = !!date && !!today && date < today;
  if (!date) return status === "varies" ? "Deadlines vary." : "The next deadline is not confirmed yet.";
  if (past) return `The last round closed on ${formatDate(date)}.`;
  return status === "confirmed" ? `The deadline is ${formatDate(date)}.` : `The next deadline is expected around ${formatDate(date)}, but it is not confirmed.`;
}

export function awardAnswer(o: Opportunity, today: string | null) {
  const hosts = hostsOf(o);
  const where = !hosts ? "in several countries" : hosts.length > 3 ? `in ${hosts.length} countries` : `in ${or.format(hosts.map(inPlace))}`;
  const lead = `${o.name}: ${MONEY[o.funding]} for ${or.format(o.levels.map((l) => STUDY[l]))} ${where}.`;
  if (o.status !== "active") return join(lead, o.status === "ended" ? "The scheme has ended." : "The scheme is paused.");
  return join(lead, o.stipend && `The living allowance is ${formatMoney(o.stipend)}.`, whoCanApply(o), whenItCloses(o, today));
}

export function countryAnswer(code: string, facts: Country | undefined, awards: Opportunity[], universities: number) {
  const place = inPlace(code);
  const full = awards.filter((o) => o.funding === "full").length;
  return join(
    facts?.living && `Living costs in ${place} are about ${formatMoney(facts.living)}.`,
    facts?.proofOfFunds && `For a student visa for ${place}, you must show funds of ${formatMoney(facts.proofOfFunds)}.`,
    facts?.workRights && `Work while studying in ${place}: ${facts.workRights}`,
    awards.length > 0 && `We list ${awards.length} ${awards.length === 1 ? "scholarship" : "scholarships"} for study in ${place}${full ? `, ${full < awards.length ? full : full === 1 ? "" : full === 2 ? "both" : "all"} with full funding`.replace("  ", " ") : ""}.`,
    universities > 0 && `We ${awards.length ? "also " : ""}list ${universities} ${universities === 1 ? "university" : "universities"} ${awards.length ? "there" : `in ${place}`}.`,
  );
}

export function universityAnswer(u: University, awards: Opportunity[], rank?: { name: string; edition: string | number; rank: string | number }) {
  const where = u.city === placeName(u.country) ? inPlace(u.country) : `${u.city}, ${placeName(u.country)}`;
  return join(
    `${u.name} is in ${where}.`,
    u.tuition && (isFree(u.tuition) ? "It charges no tuition to international students." : `Tuition for international students is, for example, ${formatMoney(u.tuition)}.`),
    rank && `It is ranked ${String(rank.rank).replace("=", "joint ")} in the ${rank.name} ${rank.edition} world ranking.`,
    awards.length > 0 && `Scholarships there include ${and.format(awards.slice(0, 3).map((o) => o.name))}.`,
  );
}

/** The next dated deadlines on a list, with their dates written out so the sentence stays true as it ages. */
export function nextToClose(awards: Opportunity[], today: string | null) {
  const next = awards
    .filter((o) => o.status === "active" && o.deadline.status === "confirmed" && o.deadline.date && (!today || o.deadline.date >= today))
    .sort((a, b) => a.deadline.date!.localeCompare(b.deadline.date!))
    .slice(0, 3);
  return next.length ? `Next confirmed deadlines: ${next.map((o) => `${o.name}, ${formatDate(o.deadline.date!)}`).join("; ")}.` : null;
}
