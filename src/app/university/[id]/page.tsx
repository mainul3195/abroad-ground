import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AwardTable } from "@/components/AwardTable";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { CurrencySelect, MoneyText } from "@/components/RatesProvider";
import { ListLinks } from "@/components/ListLinks";
import { RelatedGuides } from "@/components/RelatedGuides";
import { ShortAnswer } from "@/components/ShortAnswer";
import { Sources } from "@/components/Sources";
import { Support } from "@/components/Support";
import { TrackButton } from "@/components/tracker/TrackButton";
import { WeatherStage } from "@/components/weather/WeatherStage";
import { YearWeather } from "@/components/weather/YearWeather";
import { universityAnswer } from "@/lib/answers";
import { seasonCounts, SEASON } from "@/lib/climate";
import { awardLists, countryFacts, hasPage, opportunities, rankings, universities, weatherAt } from "@/lib/data";
import { formatMoney, isFree } from "@/lib/format";
import { after } from "@/lib/lists";
import { isHostedBy } from "@/lib/match";
import { flag, inPlace, placeByCode, placeName } from "@/lib/places";
import type { University } from "@/lib/schema";
import { describe, pageTitle, plural, SITE, sharePicture } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => universities.filter(hasPage).map(({ id }) => ({ id }));
type Props = { params: Promise<{ id: string }> };

const find = (id: string) => universities.find((u) => u.id === id && hasPage(u));
const awardsAt = (u: University) => opportunities.filter((o) => o.universityId === u.id && o.status === "active");
const ranksOf = (u: University) => rankings.sources.flatMap((s) => {
  const rank = rankings.ranks[u.id]?.[s.id];
  return rank && s.table ? [{ ...s, rank }] : [];
});
const where = (u: University) => (u.city === placeName(u.country) ? u.city : `${u.city}, ${placeName(u.country)}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const u = find((await params).id);
  if (!u) return {};
  const [ranks, awards] = [ranksOf(u), awardsAt(u).length];
  const topics = [u.tuition && "fees", awards && "scholarships", ranks.length && "ranking"].filter(Boolean);
  // Weather joins the title only where it fits.
  const title = (words: unknown[]) => `${u.name}: ${words.join(", ")}`;
  const long = title(title([...topics, "weather"]).length <= 60 ? [...topics, "weather"] : topics);
  return {
    title: pageTitle(long.length <= 65 ? long : u.name),
    description: describe(
      `${u.name} in ${where(u)}, for international students.`,
      u.tuition && (isFree(u.tuition) ? "No tuition fees." : `Tuition, for example ${formatMoney(u.tuition)}.`),
      awards > 0 && `${plural(awards, "scholarship")}.`,
      ranks[0] && `${ranks[0].name} rank ${ranks[0].rank}.`,
      `Weather: ${seasonCounts(weatherAt(u).climate).slice(0, 2).map((s) => `${plural(s.months, "month")} of ${SEASON[s.season].name.toLowerCase()}`).join(", ")}.`,
      "With official sources and professors by topic.",
    ),
    ...(hasPage(u) && sharePicture(`university-${u.id}`, u.name)),
  };
}

const Fact = ({ term, children }: { term: string; children: ReactNode }) => <div className="border-t-[1.5px] border-line py-3.5 sm:grid sm:grid-cols-[13rem_1fr] sm:gap-6"><dt className="font-semibold">{term}</dt><dd>{children}</dd></div>;

export default async function UniversityPage({ params }: Props) {
  const u = find((await params).id);
  if (!u) notFound();
  const place = placeByCode(u.country)!;
  const country = inPlace(u.country);
  const facts = countryFacts.get(u.country);
  const awards = awardsAt(u);
  const ranks = ranksOf(u);
  const national = opportunities.filter((o) => o.status === "active" && o.hosts !== "ANY" && isHostedBy(o, u.country) && o.type !== "university" && !o.universityId).slice(0, 8);
  const lists = awardLists.filter((l) => l.kind === "country" && l.code === u.country);
  const weather = weatherAt(u), city = u.city.split(",")[0];
  const nearby = after(universities.filter((x) => x.country === u.country && hasPage(x)), u, 12);

  return (
    <article>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollegeOrUniversity", name: u.name, url: u.url, mainEntityOfPage: `${SITE}/university/${u.id}/`, address: { "@type": "PostalAddress", addressLocality: u.city, addressCountry: u.country } }} />
      <WeatherStage
        city={city} {...weather}
        heading={
          <>
            <Breadcrumbs trail={[{ name: `Study in ${country}`, path: `/country/${place.slug}/` }, { name: u.name, path: `/university/${u.id}/` }]} />
            <p className="mt-6 text-lg font-medium"><span aria-hidden>{flag(u.country)}</span> {where(u)}</p>
            <h1 className="mt-1 max-w-[20ch] text-[clamp(2.1rem,5vw,3.9rem)]">{u.name}</h1>
            <div className="mt-6 flex flex-wrap gap-2">
              <a className="btn btn-main" href={u.url} target="_blank" rel="noreferrer">Official website</a>
              <TrackButton name={u.name} page={`/university/${u.id}/`} />
              {u.openalex && <Link className="btn btn-quiet" href={`/professors?at=${u.openalex}`}>Find professors here</Link>}
            </div>
          </>
        }
      >
      <div className="wrap">
      {u.note && <p className="max-w-[62ch] text-lg">{u.note}</p>}
      <ShortAnswer text={universityAnswer(u, awards, ranks[0])} name={u.name} path={`/university/${u.id}/`} sources={u.sources} />

      <YearWeather city={city} climate={weather.climate} sight={weather.sight} />

      <section className="mt-14 max-w-[62rem]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl">Costs for international students</h2><CurrencySelect /></div>
        <dl className="border-b-[1.5px] border-line">
          <Fact term="Tuition">{u.tuition ? <><MoneyText money={u.tuition} /><span className="block text-sm text-muted">Courses differ, so check the page for yours.</span></> : <span className="text-muted">We have not confirmed fees yet. See the official website.</span>}</Fact>
          {facts?.living && <Fact term={`Living costs in ${country}`}><MoneyText money={facts.living} /></Fact>}
          {facts?.proofOfFunds && <Fact term="Funds to show for the visa"><MoneyText money={facts.proofOfFunds} /></Fact>}
          {facts?.workRights && <Fact term="Work while studying">{facts.workRights}</Fact>}
        </dl>
        <p className="mt-3"><Link className="link" href={`/country/${place.slug}`}>All costs and visa rules for {country}</Link></p>
      </section>

      <section className="mt-14">
        <h2 className="mb-3 text-2xl">Scholarships at {u.name}</h2>
        {awards.length > 0 ? <AwardTable awards={awards} caption={`Scholarships at ${u.name}`} /> : <p className="max-w-[62ch]">We have not recorded an award from the university itself. That does not mean it has none, so look at its funding page.</p>}
      </section>

      {national.length > 0 && (
        <section className="mt-12 max-w-[62rem]">
          <h2 className="text-2xl">Other funding for {country}</h2>
          <p className="mb-4 mt-2 max-w-[65ch]">Each award sets which universities and courses it covers. Check that yours is included.</p>
          <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">{national.map((o) => <li key={o.id}><Link className="link" href={`/opportunity/${o.id}`}>{o.name}</Link></li>)}</ul>
        </section>
      )}

      {ranks.length > 0 && (
        <section className="mt-14 max-w-[62rem]">
          <h2 className="text-2xl">World ranking</h2>
          <table className="mt-3 w-full border-collapse text-left">
            <caption className="sr-only">World ranking positions of {u.name}</caption>
            <thead className="text-sm text-muted"><tr><th scope="col" className="w-28 py-2 pr-3 font-semibold">Position</th><th scope="col" className="py-2 font-semibold">Ranking</th></tr></thead>
            <tbody>
              {ranks.map((r) => (
                <tr key={r.id} className="border-t-[1.5px] border-line align-top">
                  <td className="py-3 pr-3 text-xl font-bold tabular-nums">{r.rank}</td>
                  <th scope="row" className="py-3 font-normal"><a className="link font-semibold" href={r.url} target="_blank" rel="noreferrer">{r.full} {r.edition}</a><span className="block text-sm text-muted">{r.notice}</span></th>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3"><Link className="link" href="/rankings">What each ranking measures</Link></p>
        </section>
      )}

      <section className="mt-14"><h2 className="mb-3 text-2xl">Sources</h2><Sources sources={u.sources} /></section>
      {nearby.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-2xl">Other universities in {country}</h2>
          <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">{nearby.map((x) => <li key={x.id}><Link className="link" href={`/university/${x.id}`}>{x.name}</Link></li>)}</ul>
        </section>
      )}
      {lists.length > 0 && <section className="mt-14"><h2 className="mb-4 text-2xl">Scholarship lists for {country}</h2><ListLinks lists={lists} /></section>}
      <section className="mt-14"><h2 className="mb-4 text-2xl">Before you apply</h2><RelatedGuides ids={["email-a-professor", "cost-to-study-abroad"]} /></section>
      <div className="mt-14"><Support /></div>
      </div>
      </WeatherStage>
    </article>
  );
}
