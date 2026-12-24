import type { Metadata } from "next";
import Link from "next/link";
import { CopyText } from "@/components/CopyText";
import { Guide } from "@/components/Guide";
import { Sources } from "@/components/Sources";
import { opportunityById } from "@/lib/data";
import { flag, placeName } from "@/lib/places";
import { pageTitle, sharePicture } from "@/lib/seo";
import type { Source } from "@/lib/schema";
import data from "../../../../knowledge/guide/no-ielts.json";

export const metadata: Metadata = { title: pageTitle("Scholarships without IELTS: official rules"), description: "Which scholarships do not require IELTS, in the words of their official pages: Commonwealth, MEXT, GKS, Sweden and Stipendium Hungaricum. And what proof they take.", ...sharePicture("guide-scholarships-without-ielts", "Scholarships without IELTS") };

const ASK = `Subject: Proof of English for [programme name], [year] entry

Dear Admissions team,

I am applying to [programme name] for [year]. My bachelor's degree at [university, country] was taught and examined in English.

Would an official letter from my university confirming this meet your English requirement, or do you need a test result? If you need a test, which ones do you accept?

Thank you,
[Full name]
[Application number, if you have one]`;

export default function NoIeltsPage() {
  return (
    <Guide id="scholarships-without-ielts" answer={<p>Yes, several well-known scholarships do not ask for IELTS. But &quot;without IELTS&quot; almost never means &quot;without English&quot;: you show it another way, or the university checks it later.</p>}>
      <section className="wide">
        <h2>What the official pages say</h2>
        <ul className="mt-4">
          {data.rules.map((r) => {
            const awards = r.awards.flatMap((id) => opportunityById(id) ?? []);
            return (
              <li key={r.id} className="border-t-[1.5px] border-line py-5">
                <h3 className="text-xl"><span aria-hidden>{flag(r.place)}</span> {r.name}</h3>
                <p className="mt-2 max-w-[68ch]">{r.rule}</p>
                <p className="mt-2 max-w-[68ch]"><strong>Still check:</strong> {r.still}</p>
                {awards.length > 0 && <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">{awards.map((o) => <Link key={o.id} className="link" href={`/opportunity/${o.id}`}>{o.name}</Link>)}</p>}
                <div className="mt-3"><Sources sources={r.sources as Source[]} /></div>
              </li>
            );
          })}
        </ul>
      </section>
      <section>
        <h2>Sweden: bachelor&apos;s degrees that count as proof</h2>
        <p className="mt-3">A bachelor&apos;s degree from these countries meets the usual English requirement: {data.swedenBachelor.map(placeName).sort().join(", ")}.</p>
      </section>
      <section>
        <h2>Four ways to show English without IELTS</h2>
        <ol className="mt-3 grid list-decimal gap-3 pl-5">
          <li><strong>A letter from your university.</strong> Often called a medium of instruction letter. It says your degree was taught in English. Ask for a stamp, a signature and a contact address. Not every university abroad accepts it.</li>
          <li><strong>Another test.</strong> TOEFL is widely accepted, and many universities take other tests too. Check the exact list on the course page before you pay.</li>
          <li><strong>The university&apos;s own check.</strong> Some hold an interview or their own exam.</li>
          <li><strong>A degree in another language.</strong> Some governments pay for a language year first. You then study in Turkish, Indonesian or Serbian, for example.</li>
        </ol>
      </section>
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl">Ask the university: an email to copy</h2><CopyText text={ASK} label="email to the admissions team" /></div>
        <p className="mt-4 whitespace-pre-line rounded-xl bg-surface p-5 sm:p-7">{ASK}</p>
      </section>
      <section>
        <h2>Be careful</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li>The scholarship, the university and the visa can each have their own English rule. You need to meet all of them.</li>
          <li>Many &quot;no IELTS&quot; lists online copy each other. Trust only the page of the scholarship or the university.</li>
          <li>Nobody can sell you a waiver. If someone asks for money for one, walk away.</li>
        </ul>
        <p className="mt-4"><Link className="link" href="/scholarships">See all scholarship lists</Link></p>
      </section>
    </Guide>
  );
}
