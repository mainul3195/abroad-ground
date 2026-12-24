import Link from "next/link";
import { GUIDES, type GuideId } from "@/lib/guides";

/** Guides that answer the next question someone has on this page. Choose them for the page, do not list them all. */
export const RelatedGuides = ({ ids }: { ids: GuideId[] }) => (
  <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
    {GUIDES.filter((g) => ids.includes(g.id)).map((g) => <li key={g.id}><Link className="link font-semibold" href={`/guides/${g.id}`}>{g.title}</Link><span className="block">{g.summary}</span></li>)}
    <li><Link className="link font-semibold" href="/prepare">How to apply to study abroad</Link><span className="block">Shortlist, documents, statement and submitting, in order.</span></li>
  </ul>
);
