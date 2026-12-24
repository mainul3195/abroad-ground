import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Support } from "@/components/Support";
import { GUIDES } from "@/lib/guides";

export const metadata: Metadata = { title: "Study abroad guides", description: "Short guides for students applying abroad: finding and emailing professors, scholarships without IELTS, applying step by step and comparing costs." };

const MORE = [
  ["/prepare", "How to apply to study abroad", "Shortlist, documents, statement and submitting, in order."],
  ["/checklist", "Application checklist to print", "Tick it online or print it, with a table for your universities."],
  ["/compare", "Study costs by country", "Tuition, living costs and work rules side by side."],
  ["/scholarships", "Scholarship lists", "Fully funded, by country and level, and by nationality."],
] as const;

export default function GuidesPage() {
  return (
    <div className="wrap pt-6">
      <Breadcrumbs trail={[{ name: "Guides", path: "/guides/" }]} />
      <h1 className="mt-4 text-[clamp(1.9rem,4vw,3rem)]">Study abroad guides</h1>
      <p className="mt-3 max-w-[60ch] text-lg">Short answers first, details after. Rules come from official pages, with links.</p>
      <ul className="mt-8 max-w-[62rem] border-b-[1.5px] border-line">
        {[...GUIDES.map((g) => [`/guides/${g.id}`, g.title, g.summary] as const), ...MORE].map(([href, title, summary]) => (
          <li key={href} className="border-t-[1.5px] border-line py-5"><h2 className="text-xl"><Link className="underline-offset-4 hover:underline" href={href}>{title}</Link></h2><p className="mt-1">{summary}</p></li>
        ))}
      </ul>
      <div className="mt-14"><Support /></div>
    </div>
  );
}
