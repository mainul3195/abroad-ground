import type { Opportunity } from "./schema";

const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
const compact = (iso: string) => iso.replaceAll("-", "");
const nextDay = (iso: string) => new Date(Date.parse(iso) + 86_400_000).toISOString().slice(0, 10);
/** Calendar files allow 75 bytes a line; 60 characters leaves room for the prefix and accents. */
const fold = (line: string) => line.match(/.{1,60}/gu)?.join("\r\n ") ?? "";

/** All-day events with reminders two weeks and two days before. */
export function toCalendar(items: Opportunity[], now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const events = items.filter((o) => o.deadline.date).flatMap((o) => [
    "BEGIN:VEVENT",
    `UID:${o.id}-${o.deadline.date}@abroad-ground`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(o.deadline.date!)}`,
    `DTEND;VALUE=DATE:${compact(nextDay(o.deadline.date!))}`,
    `SUMMARY:${escape(`${o.name} deadline${o.deadline.status === "confirmed" ? "" : " (not confirmed)"}`)}`,
    `DESCRIPTION:${escape(`${o.deadline.text}\n${o.url}`)}`,
    ...["P14D", "P2D"].flatMap((before) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escape(o.name)}`, `TRIGGER:-${before}`, "END:VALARM"]),
    "END:VEVENT",
  ]);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Abroad Ground//Deadlines//EN", ...events, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
