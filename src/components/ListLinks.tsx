import Link from "next/link";
import type { AwardList } from "@/lib/lists";

export const ListLinks = ({ lists }: { lists: AwardList[] }) => (
  <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
    {lists.map((l) => <li key={l.slug}><Link className="link" href={`/scholarships/${l.slug}`}>{l.heading}</Link> <span className="text-muted">({l.awards.length})</span></li>)}
  </ul>
);
