import type { Metadata } from "next";
import Link from "next/link";
import { Compare } from "@/components/Compare";
import { MoneyText } from "@/components/RatesProvider";
import { countryFacts, opportunities } from "@/lib/data";
import { flag, placeName, PLACES } from "@/lib/places";

export const metadata: Metadata = { title: "Compare study costs by country", description: "Tuition, living costs, visa rules and work rights for international students, country by country. Put up to four countries side by side." };

const PAIRS = ["DE,NL", "US,GB", "CA,AU", "SE,FI", "JP,KR", "MY,SG"];
const missing = <span className="text-muted">Not confirmed</span>;

export default function ComparePage() {
  const listed = PLACES.filter((p) => countryFacts.has(p.code));
  return (
    <>
      <Compare facts={Object.fromEntries(countryFacts)} opportunities={opportunities} />
      <div className="wrap">
        <p className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="font-semibold">Popular pairs:</span>
          {PAIRS.map((c) => <Link key={c} className="link" href={`/compare?c=${c}`}>{c.split(",").map(placeName).join(" and ")}</Link>)}
        </p>
        <section className="mt-16">
          <h2 className="text-3xl">Study costs in {listed.length} countries</h2>
          <p className="mt-3 max-w-[65ch] text-lg">Examples for students from abroad, in the currency each source uses. Open a country for its sources, visa rules and universities.</p>
          <div className="mt-6 overflow-x-auto pb-4" tabIndex={0} role="region" aria-label="Study costs by country">
            <table className="w-full min-w-[52rem] table-fixed border-collapse text-left align-top">
              <thead className="text-sm">
                <tr>{["Country", "Tuition example", "Living costs", "Work while studying"].map((h) => <th key={h} scope="col" className="py-2 pr-5 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody>
                {listed.map(({ code, slug, name }) => {
                  const f = countryFacts.get(code)!;
                  return (
                    <tr key={code} className="border-t-[1.5px] border-line align-top">
                      <th scope="row" className="py-3.5 pr-5 font-semibold"><Link className="underline-offset-4 hover:underline" href={`/country/${slug}`}><span aria-hidden>{flag(code)}</span> {name}</Link></th>
                      <td className="py-3.5 pr-5">{f.tuition[0] ? <><span className="block text-sm">{f.tuition[0].label}</span><MoneyText money={f.tuition[0].amount} /></> : missing}</td>
                      <td className="py-3.5 pr-5">{f.living ? <MoneyText money={f.living} /> : missing}</td>
                      <td className="py-3.5 pr-5">{f.workRights ?? missing}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
