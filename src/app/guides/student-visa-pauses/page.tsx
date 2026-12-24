import type { Metadata } from "next";
import Link from "next/link";
import { Guide } from "@/components/Guide";
import { flag, placeName } from "@/lib/places";
import { pageTitle, sharePicture } from "@/lib/seo";
import { pauseAt } from "@/lib/visa-pauses";

const TITLE = "Which countries cannot get a US or UK student visa?";
export const metadata: Metadata = { title: pageTitle(TITLE), description: "The nationalities whose new US and UK student visas are paused, who is still allowed, and where else to apply. Checked against the official rules.", ...sharePicture("guide-student-visa-pauses", TITLE) };

function Pause({ host, children }: { host: string; children: React.ReactNode }) {
  const pause = pauseAt(host)!;
  const names = pause.countries.map((code) => ({ code, name: placeName(code) })).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <div className="mt-3 grid max-w-[65ch] gap-3">{children}</div>
      <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3 lg:grid-cols-4">
        {names.map(({ code, name }) => <li key={code}><span aria-hidden>{flag(code)}</span> {name}</li>)}
      </ul>
      <p className="mt-4 text-sm text-muted">Source: <a className="link" href={pause.source.url} rel="noopener">{pause.source.title}</a>. Checked 25 December 2026.</p>
    </>
  );
}

export default function VisaPausesPage() {
  const us = pauseAt("US")!.countries.length - 1;
  return (
    <Guide id="student-visa-pauses" answer={<p>The US has paused new F, M and J visas for citizens of {us} countries, and for people who travel on Palestinian Authority documents, since 1 January 2026. The UK refuses new student visas from citizens of Afghanistan, Cameroon, Myanmar and Sudan since 26 March 2026. Both can change, so read the official page before you pay a fee.</p>}>
      <section className="wide">
        <h2>United States</h2>
        <Pause host="US"><p>These citizens cannot enter on a new student or exchange visa.</p></Pause>
        <h3 className="mt-8 text-xl">Who is still allowed</h3>
        <ul className="mt-3 grid max-w-[65ch] list-disc gap-2 pl-5">
          <li>People who already held a valid visa, or were in the US, on 1 January 2026.</li>
          <li>Dual nationals who travel on the passport of a country that is not listed.</li>
          <li>Lawful permanent residents.</li>
        </ul>
        <p className="mt-3 max-w-[65ch]">Turkmenistan was on the earlier list. Its student visas are open again.</p>
      </section>
      <section className="wide">
        <h2>United Kingdom</h2>
        <Pause host="GB"><p>The UK calls this a visa brake. It refuses Student visa applications made from outside the UK, even with a Confirmation of Acceptance for Studies.</p></Pause>
        <h3 className="mt-8 text-xl">Who is still allowed</h3>
        <ul className="mt-3 grid max-w-[65ch] list-disc gap-2 pl-5">
          <li>People already in the UK with a valid visa. They can apply to extend or switch from inside.</li>
          <li>Citizens of every other country, wherever they live.</li>
        </ul>
      </section>
      <section>
        <h2>If your country is on a list</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li><strong>Ask before you pay.</strong> Write to the university&apos;s international office. Ask if you can defer, start online or get the application fee back.</li>
          <li><strong>Apply in more than one country.</strong> <Link className="link" href="/find">Search awards for your nationality</Link>. We mark the ones that a visa pause affects.</li>
          <li><strong>Look at countries with low or no tuition.</strong> <Link className="link" href="/guides/cost-to-study-abroad">Compare the money you need</Link>.</li>
          <li><strong>Be careful with agents.</strong> Nobody can sell you a way around these rules.</li>
        </ul>
      </section>
    </Guide>
  );
}
