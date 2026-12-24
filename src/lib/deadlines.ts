import type { Opportunity } from "./schema";

/** One page per calendar month, with the same address every year, so a page keeps what it earned in search. */
const NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export type DeadlineMonth = { month: number; name: string; slug: string };
export const deadlineMonths: DeadlineMonth[] = NAMES.map((name, i) => ({ month: i + 1, name, slug: name.toLowerCase() }));

/** Below this a page says too little to be worth a place in search results. */
export const ENOUGH_DEADLINES = 5;

/** The year in which a month comes next, counting the current month as next. */
export function yearOf(month: number, today: string) {
  const [year, now] = today.split("-").map(Number);
  return month >= now ? year : year + 1;
}

/** Awards that close in that month and have not closed yet, soonest first. */
export function closingIn(all: Opportunity[], month: number, today: string) {
  const prefix = `${yearOf(month, today)}-${String(month).padStart(2, "0")}`;
  return all
    .filter((o) => o.status === "active" && o.deadline.date?.startsWith(prefix) && o.deadline.date >= today)
    .sort((a, b) => a.deadline.date!.localeCompare(b.deadline.date!) || a.name.localeCompare(b.name));
}

/** This month first, then the eleven after it. */
export const fromNow = (today: string) => {
  const now = Number(today.slice(5, 7)) - 1;
  return [...deadlineMonths.slice(now), ...deadlineMonths.slice(0, now)];
};
