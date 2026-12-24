import Link from "next/link";
import type { ReactNode } from "react";
import { GUIDES, type GuideId } from "@/lib/guides";
import { formatDate } from "@/lib/format";
import { article } from "@/lib/seo";
import { Breadcrumbs } from "./Breadcrumbs";
import { JsonLd } from "./JsonLd";
import { Support } from "./Support";

/** Frame for a guide: the answer comes first, then the detail. */
export function Guide({ id, answer, children }: { id: GuideId; answer: ReactNode; children: ReactNode }) {
  const guide = GUIDES.find((g) => g.id === id)!;
  const path = `/guides/${id}/`;
  return (
    <article className="wrap pt-6">
      <Breadcrumbs trail={[{ name: "Guides", path: "/guides/" }, { name: guide.title, path }]} />
      <JsonLd data={article({ ...guide, path })} />
      <h1 className="mt-4 max-w-[24ch] text-[clamp(1.9rem,4.6vw,3.4rem)]">{guide.title}</h1>
      <div className="mt-5 max-w-[65ch] text-xl">{answer}</div>
      <p className="mt-3 text-sm text-muted">Last checked {formatDate(guide.checked)}.</p>
      <div className="mt-12 grid grid-cols-1 gap-14 [&>section>h2]:text-2xl [&>section]:max-w-[65ch] [&>section.wide]:max-w-[62rem]">{children}</div>
      <section className="mt-16">
        <h2 className="mb-4 text-2xl">More guides</h2>
        <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
          {GUIDES.filter((g) => g.id !== id).map((g) => <li key={g.id}><Link className="link font-semibold" href={`/guides/${g.id}`}>{g.title}</Link><span className="block">{g.summary}</span></li>)}
          <li><Link className="link font-semibold" href="/prepare">How to apply to study abroad</Link><span className="block">Shortlist, documents, statement and submitting, in order.</span></li>
        </ul>
      </section>
      <div className="mt-14"><Support /></div>
    </article>
  );
}
