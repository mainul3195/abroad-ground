import { CONTACT } from "./seo";

export type HelpRequest = { name: string; nationality: string; level: string; subject: string; universities: string; award: string; start: string; background: string; test: string; money: string; needs: string[]; message: string };
export const EMPTY_REQUEST: HelpRequest = { name: "", nationality: "", level: "", subject: "", universities: "", award: "", start: "", background: "", test: "", money: "", needs: [], message: "" };
export const NEEDS = ["Choosing universities and courses", "Finding funding", "Checking my documents", "Feedback on my statement", "Going through the application form", "Contacting professors"] as const;

const LINES: [keyof HelpRequest, string][] = [
  ["name", "Name"], ["nationality", "Nationality"], ["level", "Level"], ["subject", "Subject or programme"], ["universities", "Target universities or countries"],
  ["award", "Scholarship"], ["start", "Planned start"], ["background", "Last degree and grade"], ["test", "English or other tests"], ["money", "How I plan to pay"], ["needs", "I need help with"], ["message", "Message"],
];
const said = (v: string | string[]) => (Array.isArray(v) ? v.join("; ") : v.trim());

/** The email a visitor sends from their own account. Empty answers are left out. */
export function helpEmail(r: HelpRequest) {
  const about = said(r.subject) || said(r.award) || said(r.universities);
  const subject = `Help with my application${about ? `: ${about.slice(0, 80)}` : ""}`.replace(/\s+/g, " ");
  const body = ["Hello Abroad Ground,", "", ...LINES.flatMap(([key, label]) => (said(r[key]) ? [`${label}: ${said(r[key])}`] : []))].join("\n");
  const q = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, "\r\n"))}`;
  return {
    subject, body,
    mailto: `mailto:${CONTACT}?${q}`,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
  };
}
export const missing = (r: HelpRequest) => (["nationality", "level", "subject"] as const).filter((k) => !said(r[k]));
