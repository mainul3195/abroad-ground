import type { Metadata } from "next";
import Link from "next/link";
import { Guide } from "@/components/Guide";
import { pageTitle, sharePicture } from "@/lib/seo";

const TITLE = "France tuition fees for non-EU students";
export const metadata: Metadata = { title: pageTitle(TITLE), description: "What non-EU students pay at public universities in France in 2026-2027, who still pays the lower French rate, and how to ask for a waiver under the new rule.", ...sharePicture("guide-france-tuition-fees", TITLE) };

const FEES = [["Bachelor's (licence)", "€2,902", "€178"], ["Master's", "€3,950", "€255"], ["PhD", "€398", "€398"]];
const CAPS = [["2026-2027", "30%"], ["2027-2028", "25%"], ["From autumn 2028", "20%"]];
const SOURCES = [
  ["https://www.service-public.gouv.fr/particuliers/actualites/A18927?lang=en", "Service-Public: some non-European students will pay more"],
  ["https://www.enseignementsup-recherche.gouv.fr/fr/faq-droits-d-inscription-differencies-pour-les-etudiants-extra-communautaires-103043", "French ministry of higher education: questions and answers (in French)"],
  ["https://www.campusfrance.org/en/tuition-fees-France", "Campus France: tuition fees"],
];

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <table className="mt-4 w-full border-collapse text-left">
      <thead className="text-sm text-muted"><tr>{head.map((h) => <th key={h} scope="col" className="py-2 pr-4 font-semibold">{h}</th>)}</tr></thead>
      <tbody>{rows.map(([first, ...rest]) => <tr key={first} className="border-t-[1.5px] border-line align-top"><th scope="row" className="py-3 pr-4 font-semibold">{first}</th>{rest.map((cell, i) => <td key={i} className="py-3 pr-4">{cell}</td>)}</tr>)}</tbody>
    </table>
  );
}

export default function FranceFeesPage() {
  return (
    <Guide id="france-tuition-fees" answer={<p>At a public university in France, most students from outside the EU pay €2,902 a year for a bachelor&apos;s and €3,950 for a master&apos;s in 2026-2027. Many universities used to charge everyone the low French rate. A decree of 19 May 2026 now limits those waivers, so do not count on one.</p>}>
      <section>
        <h2>Fees a year, 2026-2027</h2>
        <Table head={["Degree", "Non-EU student", "EU student"]} rows={FEES} />
        <p className="mt-4">These are the national rates for public universities. Engineering schools, business schools and private institutions set other prices. Plan for living costs too: <Link className="link" href="/country/france">see the money you must show for the visa</Link>.</p>
      </section>
      <section>
        <h2>What changed in May 2026</h2>
        <p className="mt-3">The higher rate has existed since 2019. Universities could give waivers to whole groups, and many did. Since 21 May 2026 they can only give one to a person who asks, because of that person&apos;s situation. The number is also limited.</p>
        <Table head={["Year", "Most students a university may exempt"]} rows={CAPS} />
        <p className="mt-4">The limit counts these personal waivers only. Automatic exemptions, such as a French government scholarship, are outside it.</p>
      </section>
      <section>
        <h2>Who still pays the French rate</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li>PhD students of every nationality.</li>
          <li>Citizens of the EU, the EEA, Switzerland, Monaco and Andorra, and students from Quebec.</li>
          <li>Refugees and people with subsidiary protection, and their children.</li>
          <li>Long-term residents of France, and people whose tax home has been in France for more than two years.</li>
        </ul>
        <h3 className="mt-8 text-xl">Who does not pay the higher rate for another reason</h3>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li>Holders of a French government scholarship pay no registration fee.</li>
          <li>Exchange students are exempt when their university has an agreement that treats French students the same way.</li>
          <li>Apprentices do not pay it, because their training is free by law.</li>
          <li>Students who got a waiver before 21 May 2026 keep it until the end of that degree, at the same university.</li>
        </ul>
      </section>
      <section>
        <h2>How to ask for a waiver</h2>
        <ol className="mt-3 grid list-decimal gap-3 pl-5">
          <li><strong>Find the form.</strong> Search the university&apos;s site for &ldquo;exonération droits différenciés&rdquo;. Each university has its own form and closing date.</li>
          <li><strong>Show your situation.</strong> The rule looks mostly at your money. Family problems, a crisis in your country or a disability can also count.</li>
          <li><strong>Get the answer in writing.</strong> An admission through Campus France is not a waiver. A price on Parcoursup or Mon Master is not one either.</li>
          <li><strong>Have a plan without it.</strong> Budget for the full fee until you hold the decision. If you change university, you lose the waiver.</li>
        </ol>
      </section>
      <section>
        <h2>Ways to pay less</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li><Link className="link" href="/country/france">Scholarships for France</Link>, including the ones from the French government.</li>
          <li><Link className="link" href="/guides/cost-to-study-abroad">Countries where tuition is free or low</Link>.</li>
          <li><Link className="link" href="/guides/work-while-studying">How much you can work as a student</Link>. In France it is up to 964 hours a year.</li>
        </ul>
      </section>
      <section>
        <h2>Sources</h2>
        <ul className="mt-3 grid gap-2">{SOURCES.map(([url, name]) => <li key={url}><a className="link" href={url} rel="noopener">{name}</a></li>)}</ul>
      </section>
    </Guide>
  );
}
