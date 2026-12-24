import type { Metadata } from "next";
import Link from "next/link";
import { countryFacts, opportunities, universities } from "@/lib/data";
import { CONTACT, SUPPORT_URL } from "@/lib/seo";

export const metadata: Metadata = { title: "About", description: "What Abroad Ground is, how scholarships, costs and visa rules are checked, and how the site is paid for." };

export default function AboutPage() {
  const official = opportunities.filter((o) => o.sources.some((s) => s.kind === "official")).length;
  return (
    <div className="wrap pt-6 [&>*]:max-w-[65ch]">
      <h1 className="text-[clamp(1.9rem,4.6vw,3.4rem)]">About Abroad Ground</h1>
      <p className="mt-5 text-xl">Abroad Ground is a free website for people of any nationality who want to study in another country. It shows which scholarships accept your passport, what studying costs, what the visa asks for, and who works in your field.</p>
      <p className="mt-4">It is an independent project, not tied to any university, agency or government.</p>
      <div className="mt-10 grid gap-10 [&_h2]:text-2xl [&_p]:mt-3">
        <section>
          <h2>What you can find here</h2>
          <p>{opportunities.length} scholarships and other funding, costs or visa facts for {countryFacts.size} countries, and {universities.length} universities. You need no account, and your choices stay in your own browser.</p>
        </section>
        <section>
          <h2>How facts are checked</h2>
          <p>We look for the page of the body that runs the scheme, university or visa system. {official} of the {opportunities.length} awards are backed by such a page. The others say clearly that they rest on secondary sources.</p>
          <p>AI tools help us read and compare sources. Every award and country page lists its sources and the day they were checked, so you can see for yourself. When something could not be confirmed, we leave it out and say so.</p>
          <p>Rules change and we can be wrong. Always confirm on the official page before you apply or pay. <Link className="link" href="/data">Read more about the data</Link>.</p>
        </section>
        <section>
          <h2>How the site is paid for</h2>
          <p>Visitors can <a className="link" href={SUPPORT_URL} target="_blank" rel="noreferrer">leave a tip</a>. There are no adverts, and nobody pays to be listed. A tip never changes which awards you see.</p>
        </section>
        <section>
          <h2>What we are not</h2>
          <p>We are not a university, an embassy or a licensed visa adviser. We cannot promise a place, a scholarship or a visa.</p>
        </section>
        <section>
          <h2>Contact</h2>
          <p>Found a mistake, or have a question? Write to <a className="link" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
          <p>Want help with an application? <Link className="link" href="/help">Tell us your target university and programme</Link>.</p>
        </section>
      </div>
    </div>
  );
}
