import type { Opportunity } from "./schema";
import { SITE } from "./seo";

const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
const compact = (iso: string) => iso.replaceAll("-", "");
const nextDay = (iso: string) => new Date(Date.parse(iso) + 86_400_000).toISOString().slice(0, 10);
/** Calendar files allow 75 bytes a line; 60 characters leaves room for the prefix and accents. */
const fold = (line: string) => line.match(/.{1,60}/gu)?.join("\r\n ") ?? "";

export type Event = { id: string; date: string; title: string; text: string };
const eventsOf = (items: Opportunity[]) => items.filter((o) => o.deadline.date).map((o): Event => ({
  id: o.id,
  date: o.deadline.date!,
  title: `${o.name} deadline${o.deadline.status === "confirmed" ? "" : " (not confirmed)"}`,
  text: `${o.deadline.text}\nOfficial page: ${o.url}\nNotes and documents: ${SITE}/opportunity/${o.id}/`,
}));

/** Hands a file to the browser. */
export function saveFile(text: string, type: string, file: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Phones offer to add the file to the calendar. */
export const saveCalendar = (items: Opportunity[], file: string, own: Event[] = []) => saveFile(calendar([...own, ...eventsOf(items)]), "text/calendar", file);
export const toCalendar = (items: Opportunity[], now = new Date()) => calendar(eventsOf(items), now);

/** All-day events with reminders two weeks and two days before. */
function calendar(items: Event[], now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const events = items.flatMap((e) => [
    "BEGIN:VEVENT",
    `UID:${e.id}-${e.date}@abroad-ground`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(e.date)}`,
    `DTEND;VALUE=DATE:${compact(nextDay(e.date))}`,
    `SUMMARY:${escape(e.title)}`,
    `DESCRIPTION:${escape(e.text)}`,
    ...["P14D", "P2D"].flatMap((before) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escape(e.title)}`, `TRIGGER:-${before}`, "END:VALARM"]),
    "END:VEVENT",
  ]);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Abroad Ground//Deadlines//EN", ...events, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
