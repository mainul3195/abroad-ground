import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CostCalculator } from "@/components/CostCalculator";
import { CountryOutline } from "@/components/CountryOutline";
import { ListLinks } from "@/components/ListLinks";
import { CountryOpportunities } from "@/components/CountryOpportunities";
import { CurrencySelect, MoneyText } from "@/components/RatesProvider";
import { RelatedGuides } from "@/components/RelatedGuides";
import { ShortAnswer } from "@/components/ShortAnswer";
import { VisaPause } from "@/components/VisaPause";
import { Sources } from "@/components/Sources";
import { Support } from "@/components/Support";
import { countryAnswer } from "@/lib/answers";
import { awardLists, comments, countryFacts, hasContent, hasPage, opportunities, universities } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import { after } from "@/lib/lists";
import { isHostedBy } from "@/lib/match";
import { flag, inPlace, placeBySlug, PLACES } from "@/lib/places";
import { describe, pageTitle, plural, sharePicture } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => PLACES.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const place = placeBySlug((await params).slug);
  if (!place) return {};
  const { code } = place;
  const where = inPlace(code);
  const facts = countryFacts.get(code);
  const awards = opportunities.filter((o) => o.hosts !== "ANY" && isHostedBy(o, code)).length;
  const unis = universities.filter((u) => u.country === code).length;
  return {
    title: pageTitle(facts ? `Study in ${where}: scholarships, costs, visa` : `Study in ${where}`),
    description: describe(
      `Study in ${where} as an international student${awards || unis ? `: ${[awards && plural(awards, "scholarship"), unis && plural(unis, "university", "universities")].filter(Boolean).join(" and ")}` : ""}.`,
      facts?.living && `Living costs ${formatMoney(facts.living)}.`,
      facts ? "Fees, visa and work rules, each with its source." : "See who could fund you, who can apply and where.",
    ),
    ...(hasContent(code) && sharePicture(`country-${place.slug}`, `Study in ${where}`)),
    ...(!hasContent(code) && { robots: { index: false, follow: true } }),
  };
}

const CONTEXT = {
  "official-testimonial": "Published by the provider, so expect a positive view",
  "personal-blog": "From a personal blog",
  forum: "From a public forum",
  "news-interview": "From a news interview",
};

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="border-t-[1.5px] border-line py-3.5 sm:grid sm:grid-cols-[13rem_1fr] sm:gap-6">
      <dt className="font-semibold">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default async function CountryPage({ params }: Props) {
  const place = placeBySlug((await params).slug);
  if (!place) notFound();
  const { code, name } = place;
  const facts = countryFacts.get(code);
  const here = opportunities.filter((o) => isHostedBy(o, code));
  const own = here.filter((o) => o.hosts !== "ANY" && o.status === "active");
  const voices = comments.filter((c) => c.country === code);
  const unis = universities.filter((u) => u.country === code);
  const lists = awardLists.filter((l) => "code" in l && l.code === code);
  const neighbours = after(PLACES.filter((p) => p.continent === place.continent && (hasContent(p.code) || p === place)), place, 12);
  const sections = [["#opportunities", "Opportunities"], ...(facts ? [["#facts", "Costs and visa"]] : []), ...(unis.length ? [["#universities", "Universities"]] : []), ...(voices.length ? [["#students", "Student experiences"]] : [])];

  return (
    <div className="arrive">
      <header className="wrap grid items-center gap-x-12 gap-y-6 pb-14 pt-8 lg:grid-cols-[1fr_26rem]">
        <div>
        <div className="mb-4"><Breadcrumbs trail={[{ name: `Study in ${inPlace(code)}`, path: `/country/${place.slug}/` }]} /></div>
        <h1 className="flex flex-wrap items-center gap-x-5 text-[clamp(2.1rem,5.4vw,4.1rem)]"><span aria-hidden className="text-[0.8em]">{flag(code)}</span>Study in {inPlace(code)}</h1>
        <p className="mt-4 max-w-[58ch] text-lg">{facts?.summary ?? `We have not confirmed cost and visa facts for ${name} yet. Any opportunities we know of are below.`}</p>
        {hasContent(code) && <ShortAnswer text={countryAnswer(code, facts, own, unis.length)} name={`Study in ${inPlace(code)}`} path={`/country/${place.slug}/`} sources={[...(facts?.sources ?? []), ...own.flatMap((o) => o.sources), ...unis.flatMap((u) => u.sources)]} />}
        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-2">
          {sections.map(([href, label]) => <a key={href} href={href} className="btn btn-quiet text-sm">{label}</a>)}
          {facts?.portal && <a href={facts.portal} target="_blank" rel="noreferrer" className="btn btn-quiet text-sm">Official website</a>}
          <Link href={`/compare?c=${code}`} className="btn btn-quiet text-sm">Compare with others</Link>
        </nav>
        </div>
        <div className="mx-auto w-full max-w-[17rem] max-lg:row-start-1 max-lg:max-w-[11rem] lg:max-w-none"><CountryOutline code={code} /></div>
      </header>

      <section id="opportunities" className="scroll-mt-16 bg-surface py-16">
        <div className="wrap [&>*]:max-w-[62rem]">
          <h2 className="mb-6 text-3xl">Who could fund you</h2>
          <CountryOpportunities code={code} all={here} />
          {lists.length > 0 && <div className="mt-10"><h3 className="mb-3 text-xl">Ready lists</h3><ListLinks lists={lists} /></div>}
        </div>
      </section>

      {facts && (
        <section id="facts" className="wrap [&>*]:max-w-[62rem] scroll-mt-16 py-16">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-3xl">Costs and visa</h2>
            <VisaPause host={code} />
            <CurrencySelect />
          </div>
          {code === "FR" && <p className="mb-6 max-w-[65ch]"><Link className="link font-semibold" href="/guides/france-tuition-fees">France tuition fees for non-EU students</Link>: who still pays the lower rate, and how to ask for a waiver.</p>}
          <dl className="border-b-[1.5px] border-line">
            {facts.tuition.length > 0 && (
              <Fact term="Tuition">
                <ul className="grid gap-2">{facts.tuition.map((t) => <li key={t.label}><span className="block text-sm">{t.label}</span><MoneyText money={t.amount} /></li>)}</ul>
              </Fact>
            )}
            {facts.living && <Fact term="Living costs"><MoneyText money={facts.living} /></Fact>}
            {facts.proofOfFunds && <Fact term="Funds you must show"><MoneyText money={facts.proofOfFunds} /></Fact>}
            {facts.visaFee && <Fact term="Visa fee"><MoneyText money={facts.visaFee} /></Fact>}
            {facts.workRights && <Fact term="Work while studying">{facts.workRights}</Fact>}
            {facts.postStudy && <Fact term="After you graduate">{facts.postStudy}</Fact>}
            {facts.intakes.length > 0 && <Fact term="Start dates">{facts.intakes.join(", ")}</Fact>}
            {facts.language && <Fact term="Language">{facts.language}</Fact>}
            {facts.gaps.length > 0 && <Fact term="Not confirmed">{facts.gaps.join(". ")}. Ask the embassy or your university.</Fact>}
          </dl>
          <div className="mt-8"><CostCalculator facts={facts} name={name} /></div>
          <details className="mt-6">
            <summary className="min-h-10 font-semibold">Sources for these facts</summary>
            <Sources sources={facts.sources} />
          </details>
        </section>
      )}

      {unis.length > 0 && (
        <section id="universities" className="scroll-mt-16 bg-surface py-16">
          <div className="wrap [&>*]:max-w-[62rem]">
            <h2 className="text-3xl">Universities to look at</h2>
            {unis.some((u) => u.tuition) && <p className="mt-2 text-muted">Fees are for students from abroad. Some are one example course, so check the page for yours.</p>}
            <p className="mb-5 mt-2 flex flex-wrap gap-x-5 gap-y-1"><Link className="link" href={`/professors?to=${code}`}>Find professors by topic</Link><Link className="link" href={`/rankings?to=${code}`}>See how they rank</Link></p>
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {unis.map((u) => {
                const fees = u.sources.find((s) => s.url !== u.url);
                return (
                <li key={u.id} className="border-t-[1.5px] border-line py-3.5">
                  {hasPage(u) ? <Link className="font-semibold underline underline-offset-4" href={`/university/${u.id}`}>{u.name}</Link> : <a className="font-semibold underline underline-offset-4" href={u.url} target="_blank" rel="noreferrer">{u.name}</a>}
                  <p className="text-sm text-muted">{u.city}</p>
                  {u.tuition && <p className="mt-1"><MoneyText money={u.tuition} /></p>}
                  {u.tuition && fees && <p className="text-sm"><a className="link" href={fees.url} target="_blank" rel="noreferrer">Fees: {fees.title}</a></p>}
                  {u.note && <p className="mt-1">{u.note}</p>}
                </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {voices.length > 0 && (
        <section id="students" className="wrap [&>*]:max-w-[62rem] scroll-mt-16 py-16">
          <h2 className="text-3xl">Student experiences</h2>
          <p className="mt-2 text-muted">Short summaries in our words. Follow the link to read what each student wrote.</p>
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            {voices.map((c) => (
              <li key={c.id} className="rounded-xl bg-sunk p-5">
                <p className="text-lg">{c.summary}</p>
                <p className="mt-3 font-semibold">{c.speaker}</p>
                <p className="text-sm text-muted">{CONTEXT[c.context]}. <a className="link" href={c.source.url} target="_blank" rel="noreferrer">Read the original</a></p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="wrap [&>*]:max-w-[62rem] pt-14">
        <h2 className="mb-4 text-2xl">Before you apply</h2>
        <RelatedGuides ids={["work-while-studying", "cost-to-study-abroad", "scholarships-without-ielts", "email-a-professor"]} />
        <h2 className="mb-4 mt-12 text-2xl">Also in {place.continent}</h2>
        <ul className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-3 lg:grid-cols-4">{neighbours.map((p) => <li key={p.code}><Link className="link" href={`/country/${p.slug}`}>{p.name}</Link></li>)}</ul>
      </section>
      {hasContent(code) && <div className="wrap py-12"><Support /></div>}
    </div>
  );
}
