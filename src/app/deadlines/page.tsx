import type { Metadata } from "next";
import Link from "next/link";
import { AwardTable } from "@/components/AwardTable";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Support } from "@/components/Support";
import { opportunities } from "@/lib/data";
import { closingIn, fromNow, yearOf } from "@/lib/deadlines";
import { plural } from "@/lib/seo";

export const metadata: Metadata = { title: "Scholarship deadlines by month", description: "Which scholarships for international students close next, and which close in each month of the coming year. With funding, level and the official page." };

export default function DeadlinesPage() {
  const today = process.env.BUILD_DAY!;
  const months = fromNow(today).map((m) => ({ ...m, year: yearOf(m.month, today), awards: closingIn(opportunities, m.month, today) }));
  const next = months.flatMap((m) => m.awards).slice(0, 15);
  const undated = opportunities.filter((o) => o.status === "active" && !o.deadline.date).length;
  return (
    <div className="wrap pt-6">
      <Breadcrumbs trail={[{ name: "Deadlines", path: "/deadlines/" }]} />
      <h1 className="mt-4 text-[clamp(1.9rem,4.6vw,3.4rem)]">Scholarship deadlines by month</h1>
      <p className="mt-3 max-w-[62ch] text-lg">Choose a month to see what closes then. Most dated awards here close between January and April, so start about six months ahead.</p>
      <ul className="mt-8 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {months.map((m) => (
          <li key={m.slug}><Link href={`/deadlines/${m.slug}`} className="flex min-h-13 items-center justify-between gap-3 rounded-xl bg-surface px-4 py-2.5 font-semibold hover:bg-sunk">{m.name} {m.year}<span className="font-normal text-muted">{m.awards.length || "None yet"}</span></Link></li>
        ))}
      </ul>
      <section className="mt-14">
        <h2 className="mb-2 text-2xl">Closing next</h2>
        <AwardTable awards={next} caption="Scholarships that close next" />
      </section>
      <section className="mt-12 max-w-[65ch]">
        <h2 className="text-2xl">Awards without a date here</h2>
        <p className="mt-3">{plural(undated, "award")} on this site {undated === 1 ? "has" : "have"} no single date. Some leave it to each embassy or university, and others have not published the next round. <Link className="link" href="/find">Search them all</Link>, then ask the office named on the official page.</p>
      </section>
      <div className="mt-14"><Support /></div>
    </div>
  );
}
