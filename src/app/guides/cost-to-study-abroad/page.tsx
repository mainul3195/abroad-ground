import type { Metadata } from "next";
import Link from "next/link";
import { Guide } from "@/components/Guide";
import { CurrencySelect, MoneyText } from "@/components/RatesProvider";
import { countryFacts } from "@/lib/data";
import { flag, PLACES } from "@/lib/places";
import { pageTitle, sharePicture } from "@/lib/seo";

export const metadata: Metadata = { title: pageTitle("How much money do you need to study abroad?"), description: "Living costs for students by country, the money you must show for a visa in Germany, the UK, Canada, Australia and more, and where tuition is free or low.", ...sharePicture("guide-cost-to-study-abroad", "How much money do you need to study abroad?") };

const FREE = ["DE", "CZ", "SK", "BR"];
const COSTS = [
  ["Tuition", "Often the largest part. Paid each semester or year, sometimes before the visa."],
  ["Living costs", "Rent, food, transport and phone. A capital city usually costs more than a small one."],
  ["Visa and permit", "The application fee, and in some countries a health charge on top."],
  ["Before you leave", "Language test, application fees, translations, flight, first rent and deposit."],
  ["Health insurance", "Required in many countries. Some universities include it."],
];

export default function CostGuidePage() {
  const known = PLACES.filter((p) => countryFacts.get(p.code)?.proofOfFunds);
  const living = PLACES.filter((p) => countryFacts.get(p.code)?.living);
  return (
    <Guide id="cost-to-study-abroad" answer={<p>Plan for tuition plus one year of living costs. For the visa, most countries want proof that you already have the living part. Germany asks for EUR 11,904 a year, France EUR 877.50 a month and Australia AUD 29,710 a year.</p>}>
      <section className="wide">
        <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl">Money you must show for a student visa</h2><CurrencySelect /></div>
        <p className="mt-2 max-w-[65ch]">For one student from abroad in the {known.length} countries where we found an amount. A few come from secondary guides, and we say so. Tuition is usually extra. Amounts change often, so open the country for its source before you apply.</p>
        <div className="mt-4 overflow-x-auto pb-2" tabIndex={0} role="region" aria-label="Money to show for a student visa">
          <table className="w-full border-collapse text-left">
            <thead className="text-sm text-muted"><tr>{["Country", "Amount to show"].map((h) => <th key={h} scope="col" className="py-2 pr-5 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {known.map((p) => (
                <tr key={p.code} className="border-t-[1.5px] border-line align-top">
                  <th scope="row" className="w-36 py-3 pr-4 sm:w-52 font-semibold"><Link className="link" href={`/country/${p.slug}`}><span aria-hidden>{flag(p.code)}</span> {p.name}</Link></th>
                  <td className="py-3 pr-5"><MoneyText money={countryFacts.get(p.code)!.proofOfFunds!} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="wide">
        <h2 className="text-2xl">What students spend on living, by country</h2>
        <p className="mt-2 max-w-[65ch]">Rent, food, transport and daily costs for one student, without tuition, in {living.length} countries. Most figures come from governments and universities. The visa amount above can be lower than what you really spend.</p>
        <div className="mt-4 overflow-x-auto pb-2" tabIndex={0} role="region" aria-label="Student living costs by country">
          <table className="w-full border-collapse text-left">
            <thead className="text-sm text-muted"><tr>{["Country", "Living costs"].map((h) => <th key={h} scope="col" className="py-2 pr-5 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {living.map((p) => (
                <tr key={p.code} className="border-t-[1.5px] border-line align-top">
                  <th scope="row" className="w-36 py-3 pr-4 sm:w-52 font-semibold"><Link className="link" href={`/country/${p.slug}`}><span aria-hidden>{flag(p.code)}</span> {p.name}</Link></th>
                  <td className="py-3 pr-5"><MoneyText money={countryFacts.get(p.code)!.living!} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2>Where tuition is free or low</h2>
        <ul className="mt-3 grid gap-4">
          {FREE.map((code) => { const p = PLACES.find((x) => x.code === code)!; return <li key={code}><Link className="link font-semibold" href={`/country/${p.slug}`}>{p.name}</Link><span className="block">{countryFacts.get(code)!.summary}</span></li>; })}
        </ul>
        <p className="mt-4">Free tuition does not mean free study. You still pay rent and food, and still show the visa money. <Link className="link" href="/compare">Compare tuition and living costs in every country</Link>.</p>
      </section>
      <section className="wide">
        <h2>What to count</h2>
        <dl className="mt-3">{COSTS.map(([part, what]) => <div key={part} className="border-t-[1.5px] border-line py-3 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-6"><dt className="font-semibold">{part}</dt><dd>{what}</dd></div>)}</dl>
      </section>
      <section>
        <h2>How people usually prove the money</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li><strong>Bank statements</strong>, often for several months. Explain any large recent deposit.</li>
          <li><strong>A blocked account</strong>, common for Germany. You get a fixed part each month.</li>
          <li><strong>A sponsor</strong>, such as a parent, with their statements and proof of your relationship.</li>
          <li><strong>A scholarship letter</strong>. A full award often replaces the other proof.</li>
          <li><strong>An education loan letter</strong>, where the embassy accepts it.</li>
        </ul>
        <p className="mt-4">The visa office decides which of these it takes. Never borrow money for a few days to fill an account. Officers look for that, and a refusal can follow you to the next application.</p>
      </section>
      <section>
        <h2>Four ways to need less</h2>
        <ol className="mt-3 grid list-decimal gap-2 pl-5">
          <li><Link className="link" href="/scholarships/fully-funded-masters">Fully funded awards</Link> pay tuition and living costs together.</li>
          <li>Funded PhDs. In many countries a PhD student gets a salary or an allowance.</li>
          <li>Smaller cities. Rent makes the largest difference after tuition.</li>
          <li>Work rights. Check the weekly limit on the country page, but do not count on this money for the visa.</li>
        </ol>
      </section>
    </Guide>
  );
}
