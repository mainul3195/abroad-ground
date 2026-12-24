import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ListLinks } from "@/components/ListLinks";
import { Support } from "@/components/Support";
import { awardLists, opportunities } from "@/lib/data";
import { LEVELS } from "@/lib/lists";

export const metadata: Metadata = { title: "Scholarship lists by country and level", description: "Scholarships for international students in ready lists: fully funded, by country, level, subject and nationality. Each award links to its official page." };

export default function ScholarshipsPage() {
  const nationalities = awardLists.filter((l) => l.kind === "nationality").sort((a, b) => a.heading.localeCompare(b.heading));
  return (
    <div className="wrap pt-6">
      <Breadcrumbs trail={[{ name: "Scholarship lists", path: "/scholarships/" }]} />
      <h1 className="mt-4 text-[clamp(1.9rem,4vw,3rem)]">Scholarship lists</h1>
      <p className="mt-3 max-w-[62ch] text-lg">Ready lists from the {opportunities.length} awards we track. To combine your own nationality, level and country, <Link className="link" href="/find">use the search</Link>.</p>
      <section className="mt-10"><h2 className="mb-4 text-2xl">Fully funded</h2><ListLinks lists={awardLists.filter((l) => l.kind === "funding")} /></section>
      {LEVELS.map(({ level, label }) => (
        <section key={level} className="mt-10"><h2 className="mb-4 text-2xl">{label} scholarships by country</h2><ListLinks lists={awardLists.filter((l) => l.kind === "country" && l.level === level)} /></section>
      ))}
      <section className="mt-10"><h2 className="mb-4 text-2xl">By subject</h2><ListLinks lists={awardLists.filter((l) => l.kind === "subject")} /></section>
      <section className="mt-10"><h2 className="text-2xl">By deadline</h2><p className="mt-2"><Link className="link" href="/deadlines">See which scholarships close in each month</Link></p></section>
      <section className="mt-10">
        <h2 className="text-2xl">By nationality</h2>
        <p className="mb-4 mt-2 max-w-[65ch]">These cover awards kept for certain countries. If yours is missing, set your nationality in the search to see everything open to you.</p>
        <ListLinks lists={nationalities} />
      </section>
      <div className="mt-14"><Support /></div>
    </div>
  );
}
