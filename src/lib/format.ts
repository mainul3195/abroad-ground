import type { Level, Money, Opportunity } from "./schema";

export const LEVEL_LABEL: Record<Level, string> = {
  bachelor: "Bachelor's", master: "Master's", phd: "PhD", research: "Research stay", short: "Short course",
};
export const FUNDING_LABEL: Record<Opportunity["funding"], string> = {
  full: "Full funding", partial: "Partial funding", tuition: "Tuition only", varies: "Funding varies",
};
export const TYPE_LABEL: Record<Opportunity["type"], string> = {
  government: "Government", university: "University", multilateral: "International body", foundation: "Foundation",
};
const PER = { month: "a month", year: "a year", semester: "a semester", programme: "for the programme", once: "" } as const;

const number = (n: number) => n.toLocaleString("en", { maximumFractionDigits: 0 });

export const isFree = (m: Money) => m.min === 0 && !m.max;

export function formatMoney(m: Money) {
  if (isFree(m)) return "Free";
  const range = m.max && m.max !== m.min ? `${number(m.min)} to ${number(m.max)}` : number(m.min);
  return `${m.currency} ${range} ${PER[m.per]}`.trim();
}

/** Two significant figures is as precise as a converted estimate deserves. */
const rough = (n: number) => {
  if (n < 10) return Math.round(n);
  const step = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / step) * step;
};

export const convert = (n: number, from: string, to: string, rates: Record<string, number>) =>
  rates[from] && rates[to] ? (n / rates[from]) * rates[to] : null;

export function formatConverted(m: Money, to: string, rates: Record<string, number>) {
  if (m.currency === to || isFree(m)) return null;
  const min = convert(m.min, m.currency, to, rates);
  if (min === null) return null;
  const max = m.max && m.max !== m.min ? convert(m.max, m.currency, to, rates) : null;
  return `about ${to} ${number(rough(min))}${max ? ` to ${number(rough(max))}` : ""}`;
}

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
