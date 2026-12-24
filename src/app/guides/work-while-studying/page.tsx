import type { Metadata } from "next";
import Link from "next/link";
import { Guide } from "@/components/Guide";
import { countryFacts } from "@/lib/data";
import { flag, PLACES } from "@/lib/places";
import { pageTitle, sharePicture } from "@/lib/seo";

const TITLE = "Work hours for international students by country";
export const metadata: Metadata = { title: pageTitle(TITLE), description: "How many hours international students can work in Germany, the UK, Canada, Australia, Japan and more, and how long you can stay after graduation.", ...sharePicture("guide-work-while-studying", TITLE) };

function Rules({ field, head, label }: { field: "workRights" | "postStudy"; head: string; label: string }) {
  const known = PLACES.filter((p) => countryFacts.get(p.code)?.[field]);
  return (
    <div className="mt-4 overflow-x-auto pb-2" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full border-collapse text-left">
        <thead className="text-sm text-muted"><tr>{["Country", head].map((h) => <th key={h} scope="col" className="py-2 pr-5 font-semibold">{h}</th>)}</tr></thead>
        <tbody>
          {known.map((p) => (
            <tr key={p.code} className="border-t-[1.5px] border-line align-top">
              <th scope="row" className="w-36 py-3 pr-4 font-semibold sm:w-52"><Link className="link" href={`/country/${p.slug}`}><span aria-hidden>{flag(p.code)}</span> {p.name}</Link></th>
              <td className="max-w-[60ch] py-3 pr-5">{countryFacts.get(p.code)![field]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function WorkGuidePage() {
  const count = (field: "workRights" | "postStudy") => [...countryFacts.values()].filter((c) => c[field]).length;
  return (
    <Guide id="work-while-studying" answer={<p>Many countries let international students work about 20 hours a week in term and more in the holidays. Germany counts days instead: 140 full days a year. Canada allows 24 hours a week off campus, Japan 28 and the Netherlands 16.</p>}>
      <section className="wide">
        <h2>Work while you study</h2>
        <p className="mt-2 max-w-[65ch]">The rule we found for {count("workRights")} countries. It is for students who hold a student visa or permit. Citizens of the EU usually have no limit inside the EU. Open a country for its sources.</p>
        <Rules field="workRights" head="How much you can work" label="Work rules for students by country" />
      </section>
      <section className="wide">
        <h2>Stay and work after you graduate</h2>
        <p className="mt-2 max-w-[65ch]">The time you get to look for a job, or a permit to work, in {count("postStudy")} countries.</p>
        <Rules field="postStudy" head="After your degree" label="Rules after graduation by country" />
      </section>
      <section>
        <h2>Before you count on a job</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li><strong>Visa money comes first.</strong> Most visa offices do not accept future wages as proof of funds. <Link className="link" href="/guides/cost-to-study-abroad">See what you must show</Link>.</li>
          <li><strong>Read your own permit.</strong> The limit printed there is the one that counts. It can be lower for language or foundation courses.</li>
          <li><strong>Going over the limit is serious.</strong> It can end your permit and hurt your next visa. Unpaid and online work can count too.</li>
          <li><strong>Your scholarship may say no.</strong> Many full awards limit or forbid a side job.</li>
          <li><strong>Campus jobs are often treated differently.</strong> In Germany, student assistant work at a university is outside the yearly limit.</li>
        </ul>
      </section>
      <section>
        <h2>Need less from a job</h2>
        <p className="mt-3">A <Link className="link" href="/scholarships/fully-funded-masters">fully funded master&apos;s</Link> or a <Link className="link" href="/scholarships/fully-funded-phd">funded PhD</Link> pays living costs, so you can study without a second job.</p>
      </section>
    </Guide>
  );
}
