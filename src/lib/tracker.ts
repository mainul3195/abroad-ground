import { daysBetween } from "./format";

/** One application, as the visitor keeps it. Everything here stays in the browser unless they save a backup file. */
export const STATUSES = ["Shortlisted", "Preparing", "Submitted", "Interview", "Offer", "Not accepted", "Withdrawn"] as const;
export const DOC_STATES = ["To do", "In progress", "Ready", "Sent"] as const;
export const PROF_STATES = ["To contact", "Emailed", "Replied", "Meeting planned", "Will supervise", "Not taking students"] as const;
export type Status = (typeof STATUSES)[number];
export type Doc = { name: string; state: (typeof DOC_STATES)[number] };
export type Contact = { name: string; email: string; state: (typeof PROF_STATES)[number]; /** Day of the last contact. */ date: string; note: string };
export type Application = {
  id: string;
  name: string;
  programme: string;
  /** Our own page about it, such as /university/oxford/. */
  page: string;
  portal: string;
  deadline: string;
  status: Status;
  docs: Doc[];
  professors: Contact[];
  note: string;
};

export const FIRST_DOCS = ["Statement of purpose", "CV", "Recommendation letters", "Transcripts", "Language test", "Passport copy"];
export const MOST = 200;
/** Our guide says to wait one to two weeks before a single follow-up. */
export const FOLLOW_UP = 10;
export const OPEN: Status[] = ["Shortlisted", "Preparing"];
const SOON = 45;

const text = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
const oneOf = <T extends string>(all: readonly T[], v: unknown) => (all.includes(v as T) ? (v as T) : all[0]);
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : "");
const rows = (v: unknown) => (Array.isArray(v) ? v.slice(0, MOST).filter((r): r is Record<string, unknown> => !!r && typeof r === "object") : []);
/** Only web addresses. Anything else could run code when pressed. */
export const webAddress = (v: string) => (/^https?:\/\/\S+$/i.test(v.trim()) ? v.trim() : "");

/** Reads applications from storage or a backup file. Damaged parts become empty instead of breaking the page. */
export function cleanApplications(value: unknown): Application[] {
  const seen = new Set<string>();
  return rows(value).flatMap((a) => {
    const id = text(a.id, 60), name = text(a.name);
    if (!id || !name || seen.has(id)) return [];
    seen.add(id);
    return [{
      id, name,
      programme: text(a.programme),
      page: /^\/(university|opportunity)\/[a-z0-9-]+\/$/.test(text(a.page)) ? text(a.page) : "",
      portal: text(a.portal, 500),
      deadline: day(a.deadline),
      status: oneOf(STATUSES, a.status),
      docs: rows(a.docs).map((d) => ({ name: text(d.name), state: oneOf(DOC_STATES, d.state) })),
      professors: rows(a.professors).map((p) => ({ name: text(p.name), email: text(p.email), state: oneOf(PROF_STATES, p.state), date: day(p.date), note: text(p.note, 2000) })),
      note: text(a.note, 5000),
    }];
  });
}

export const newApplication = (part: Partial<Application> & { name: string }): Application => ({
  id: crypto.randomUUID(), programme: "", page: "", portal: "", deadline: "", status: "Shortlisted", professors: [], note: "",
  docs: FIRST_DOCS.map((name) => ({ name, state: "To do" })), ...part,
});

export const finished = (d: Doc) => d.state === "Ready" || d.state === "Sent";
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Puts a professor under the application to that university, or starts one. */
export function withProfessor(apps: Application[], university: string, name: string, page = ""): Application[] {
  const person: Contact = { name, email: "", state: "To contact", date: "", note: "" };
  const home = apps.find((a) => same(a.name, university));
  if (!home) return [...apps, newApplication({ name: university, page, professors: [person] })];
  if (home.professors.some((p) => same(p.name, name))) return apps;
  return apps.map((a) => (a === home ? { ...a, professors: [...a.professors, person] } : a));
}
export const hasProfessor = (apps: Application[], university: string, name: string) => apps.some((a) => same(a.name, university) && a.professors.some((p) => same(p.name, name)));

/** Closest deadline first. Applications without a date follow, and closed ones come last. */
export function inOrder(apps: Application[]) {
  const rank = (a: Application) => (a.status === "Not accepted" || a.status === "Withdrawn" ? 2 : OPEN.includes(a.status) ? 0 : 1);
  return [...apps].sort((a, b) => rank(a) - rank(b) || (a.deadline || "9999").localeCompare(b.deadline || "9999") || a.name.localeCompare(b.name));
}

export type Step = { id: string; app: string; text: string; urgent: boolean };
/** What to do next, worked out from dates and states only. Most urgent first. */
export function nextSteps(apps: Application[], today: string): Step[] {
  const steps = apps.flatMap((a) => {
    if (a.status === "Not accepted" || a.status === "Withdrawn") return [];
    const out: (Step & { due: number })[] = [];
    const add = (key: string, due: number, text: string, urgent = false) => out.push({ id: `${a.id}-${key}`, app: a.id, text, urgent, due });
    if (OPEN.includes(a.status)) {
      const left = a.deadline ? daysBetween(today, a.deadline) : null;
      const open = a.docs.filter((d) => !finished(d)).length;
      if (left === null) add("date", 400, `Find the deadline for ${a.name} and write it down`);
      else if (left < 0) add("late", -1, `The deadline for ${a.name} has passed. Did you submit?`, true);
      else if (left <= SOON) add("docs", left, `${a.name} closes ${left === 0 ? "today" : left === 1 ? "tomorrow" : `in ${left} days`}${open ? `, ${open} ${open === 1 ? "document" : "documents"} not ready` : ". Everything is ready to submit"}`, left <= 14);
    }
    a.professors.forEach((p, i) => {
      const waited = p.date ? daysBetween(p.date, today) : null;
      if (p.state === "Emailed" && waited !== null && waited >= FOLLOW_UP) add(`follow-${i}`, 20, `${p.name} has not replied for ${waited} days. Send one short follow-up`);
      if (p.state === "Replied") add(`answer-${i}`, 5, `${p.name} replied. Answer, or plan a meeting`);
      if (p.state === "To contact" && OPEN.includes(a.status)) add(`write-${i}`, 60, `Write to ${p.name} at ${a.name}`);
    });
    return out;
  });
  return steps.sort((a, b) => a.due - b.due).map(({ id, app, text, urgent }) => ({ id, app, text, urgent }));
}
