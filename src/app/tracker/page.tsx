import type { Metadata } from "next";
import Link from "next/link";
import { Support } from "@/components/Support";
import { Tracker } from "@/components/tracker/Tracker";
import { hasPage, listed, universities } from "@/lib/data";

export const metadata: Metadata = { title: "University application tracker", description: "Track every university and scholarship application in one place: deadlines, documents, professor replies and results. Free, with no account." };

const KEEPS = [
  ["Where you applied", "Every university or scholarship, its programme, portal and status, from shortlisted to offer."],
  ["Documents", "Which are ready, which are in progress and which have been sent, for each application on its own."],
  ["Professors", "Who you wrote to and when, and what they answered. After ten days without a reply, the page reminds you to follow up."],
  ["Deadlines", "Days left on each pass. Add them all to your calendar with reminders two weeks and two days before."],
];

export default function TrackerPage() {
  const names = universities.map((u) => ({ name: u.name, page: hasPage(u) ? `/university/${u.id}/` : "" }));
  return (
    <div className="wrap min-h-[60vh] pt-6">
      <h1 className="text-[clamp(1.9rem,4vw,3rem)]">Track your applications in one place</h1>
      <p className="mt-3 max-w-[62ch] text-lg">Universities, documents, professors and deadlines together. Free, with no account.</p>
      <Tracker opportunities={listed} universities={names} />
      <section className="mt-16 max-w-[62rem]">
        <h2 className="text-2xl">What the tracker keeps</h2>
        <dl className="mt-3">{KEEPS.map(([what, how]) => <div key={what} className="border-t-[1.5px] border-line py-3 sm:grid sm:grid-cols-[13rem_1fr] sm:gap-6"><dt className="font-semibold">{what}</dt><dd>{how}</dd></div>)}</dl>
        <p className="mt-4">Prefer paper? <Link className="link" href="/checklist">Print the checklist</Link>. Not sure where to start? <Link className="link" href="/prepare">Read how to apply</Link>.</p>
      </section>
      <div className="mt-14"><Support /></div>
    </div>
  );
}
