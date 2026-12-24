import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AwardTable } from "@/components/AwardTable";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ListLinks } from "@/components/ListLinks";
import { MoneyText } from "@/components/RatesProvider";
import { Support } from "@/components/Support";
import { nextToClose } from "@/lib/answers";
import { awardLists, countryFacts, listBySlug, opportunities } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { LEVELS, type AwardList } from "@/lib/lists";
import { filterOpportunities, matchPassport } from "@/lib/match";
import { inPlace, placeByCode, placeName } from "@/lib/places";
import type { Opportunity } from "@/lib/schema";
import { describe, itemList, newestCheck, pageTitle, plural, sharePicture } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => awardLists.map(({ slug }) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };

const ALL = { from: null, to: [], levels: [], funding: [], types: [], query: "", confirmedOnly: false, hideClosed: false };
/** Soonest deadline first, closed rounds last. */
const inOrder = (awards: Opportunity[]) => filterOpportunities(awards, ALL, placeName, process.env.BUILD_DAY ?? null).map((r) => r.opportunity);
const noLimit = (o: Opportunity) => o.eligibility.mode === "open" && !o.eligibility.exclude.length && !o.eligibility.excludeRegions.length;
const nounOf = (l: AwardList) => LEVELS.find((x) => "level" in l && x.level === l.level)?.noun;

function intro(list: AwardList) {
  const { awards } = list;
  const full = awards.filter((o) => o.funding === "full").length;
  const free = awards.filter(noLimit).length;
  const open = free > 0 && ` ${free === awards.length ? "All" : free} ${free === 1 ? "has" : "have"} no nationality limit.`;
  if (list.kind === "nationality") return `${plural(awards.length, "award")} kept for certain countries ${awards.length === 1 ? "includes" : "include"} ${inPlace(list.code)}.${full ? ` ${full} of them ${full === 1 ? "gives" : "give"} full funding.` : ""}`;
  if (list.kind === "subject") return `${plural(awards.length, "award")} we track ${awards.length === 1 ? "is" : "are"} meant for ${list.subject}.${full ? ` ${full} ${full === 1 ? "gives" : "give"} full funding.` : ""}${open || ""} Most other awards take any subject.`;
  if (list.kind === "funding") return `We track ${plural(awards.length, "award")} that ${awards.length === 1 ? "gives" : "give"} full funding for ${nounOf(list)} abroad.${open || ""}`;
  return `We track ${plural(awards.length, "scholarship")} for ${nounOf(list)} in ${inPlace(list.code)}.${full ? ` ${full} ${full === 1 ? "gives" : "give"} full funding.` : ""}${open || ""}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const list = listBySlug((await params).slug);
  if (!list) return {};
  return { title: pageTitle(list.heading), description: describe(intro(list), "Compare funding, who can apply and deadlines.", "Each links to its official page."), ...sharePicture(`list-${list.slug}`, list.heading) };
}

export default async function ListPage({ params }: Props) {
  const list = listBySlug((await params).slug);
  if (!list) notFound();
  const { heading, kind, slug } = list;
  const awards = inOrder(list.awards);
  const closing = nextToClose(list.awards, process.env.BUILD_DAY ?? null);
  const place = "code" in list ? placeByCode(list.code)! : null;
  const facts = kind === "country" ? countryFacts.get(list.code) : undefined;
  const everyone = kind === "nationality" ? inOrder(opportunities.filter((o) => o.funding === "full" && noLimit(o))) : [];
  const search = kind === "subject" ? "" : kind === "nationality" ? `from=${list.code}` : `${kind === "country" ? `to=${list.code}&` : "funding=full&"}level=${list.level}`;
  const related = awardLists.filter((l) => l.slug !== slug && (
    kind === "nationality" || kind === "subject" ? l.kind === "funding" || (kind === "subject" && l.kind === kind)
    : kind === "funding" ? l.kind === "funding" || (l.kind === "country" && l.level === list.level)
    : (l.kind === "country" && l.code === list.code) || ("level" in l && l.level === list.level)
  ));

  return (
    <div className="wrap pt-6">
      <Breadcrumbs trail={[{ name: "Scholarship lists", path: "/scholarships/" }, { name: heading, path: `/scholarships/${slug}/` }]} />
      <JsonLd data={itemList(heading, awards.map((o) => ({ name: o.name, path: `/opportunity/${o.id}/` })))} />
      <h1 className="mt-4 max-w-[22ch] text-[clamp(1.9rem,4.6vw,3.4rem)]">{heading}</h1>
      <p className="mt-4 max-w-[62ch] text-lg">{intro(list)}</p>
      {closing && <p className="mt-3 max-w-[65ch] border-l-4 border-accent pl-4">{closing}</p>}
      <p className="mt-2 text-sm text-muted">Sources last checked {formatDate(newestCheck(awards.flatMap((o) => o.sources))!)}. We do not list every award that exists.</p>
      <p className="mt-5"><Link className="btn btn-main" href={search ? `/find?${search}` : "/find"}>{kind === "nationality" ? "See everything open to you" : kind === "subject" ? "Search awards for any subject" : "Filter this list by nationality"}</Link></p>

      <section className="mt-10">
        {kind === "nationality" && <h2 className="mb-2 text-2xl">Awards that name {inPlace(list.code)} or its region</h2>}
        <AwardTable awards={awards} caption={heading} reason={kind === "nationality" ? (o) => matchPassport(o, list.code, placeName(list.code)).reason : undefined} />
      </section>

      {everyone.length > 0 && place && (
        <section className="mt-14">
          <h2 className="text-2xl">Fully funded, with no nationality limit</h2>
          <p className="mb-4 mt-2 max-w-[65ch]">{everyone.length} more awards give full funding to students of any nationality. These have the nearest dates.</p>
          <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">{everyone.slice(0, 10).map((o) => <li key={o.id}><Link className="link" href={`/opportunity/${o.id}`}>{o.name}</Link></li>)}</ul>
          <p className="mt-4 max-w-[65ch] text-sm text-muted">Some awards also depend on where you live or where you studied. Read the rules on the official page.</p>
        </section>
      )}

      {kind === "country" && place && (
        <section className="mt-14 max-w-[62rem]">
          <h2 className="text-2xl">What studying in {inPlace(list.code)} costs</h2>
          {facts && (facts.tuition.length > 0 || facts.living) ? (
            <dl className="mt-3 grid gap-x-10 sm:grid-cols-2">
              {facts.tuition.map((t) => <div key={t.label} className="border-t-[1.5px] border-line py-3"><dt className="font-semibold">Tuition: {t.label}</dt><dd><MoneyText money={t.amount} /></dd></div>)}
              {facts.living && <div className="border-t-[1.5px] border-line py-3"><dt className="font-semibold">Living costs</dt><dd><MoneyText money={facts.living} /></dd></div>}
            </dl>
          ) : <p className="mt-2">We have not confirmed typical costs yet.</p>}
          <p className="mt-3"><Link className="link" href={`/country/${place.slug}`}>Visa rules, work rights and universities in {inPlace(list.code)}</Link></p>
        </section>
      )}

      <section className="mt-14"><h2 className="mb-4 text-2xl">Related lists</h2><ListLinks lists={related.slice(0, 12)} /></section>
      <div className="mt-14"><Support /></div>
    </div>
  );
}
