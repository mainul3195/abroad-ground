import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AwardActions } from "@/components/AwardActions";
import { DeadlineText, Hosts, SaveButton } from "@/components/OpportunityCard";
import { PersonalMatch } from "@/components/PersonalMatch";
import { CurrencySelect, MoneyText } from "@/components/RatesProvider";
import { RelatedGuides } from "@/components/RelatedGuides";
import { ShortAnswer } from "@/components/ShortAnswer";
import { Sources } from "@/components/Sources";
import { Support } from "@/components/Support";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ListLinks } from "@/components/ListLinks";
import { awardAnswer } from "@/lib/answers";
import { awardLists, hasPage, opportunities, opportunityById, universities } from "@/lib/data";
import { FUNDING_LABEL, LEVEL_LABEL, TYPE_LABEL } from "@/lib/format";
import { hostsOf, similarTo } from "@/lib/match";
import { flag, inPlace, placeByCode, placeName } from "@/lib/places";
import { REGION_LABEL } from "@/lib/regions";
import { pauseAt } from "@/lib/visa-pauses";
import { grant, opportunityDescription, opportunityTitle, sharePicture } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => opportunities.map(({ id }) => ({ id }));
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const o = opportunityById((await params).id);
  return o ? { title: opportunityTitle(o), description: opportunityDescription(o), ...sharePicture(`award-${o.id}`, o.name) } : {};
}

export default async function OpportunityPage({ params }: Props) {
  const o = opportunityById((await params).id);
  if (!o) notFound();
  const hosts = hostsOf(o);
  const official = o.sources.some((s) => s.kind === "official");
  const { eligibility: e } = o;
  const university = universities.find((u) => u.id === o.universityId && hasPage(u));
  const lists = awardLists.filter((l) => l.kind !== "nationality" && l.awards.includes(o)).slice(0, 9);
  const research = o.levels.includes("phd") || o.levels.includes("research");
  const professors = university?.openalex ? { href: `/professors?at=${university.openalex}`, label: `Find professors at ${university.name}` } : hosts?.length === 1 ? { href: `/professors?to=${hosts[0]}`, label: `Find professors in ${inPlace(hosts[0])}` } : { href: "/professors", label: "Find professors in your field" };
  const similar = similarTo(o, opportunities, process.env.BUILD_DAY ?? null);
  const barred = [...e.excludeRegions.map((r) => REGION_LABEL[r]), ...e.exclude.map(inPlace)];

  return (
    <article className="arrive wrap pt-8">
      <Breadcrumbs trail={[hosts?.length === 1 ? { name: `Study in ${inPlace(hosts[0])}`, path: `/country/${placeByCode(hosts[0])?.slug}/` } : { name: "Scholarships", path: "/find/" }, { name: o.name, path: `/opportunity/${o.id}/` }]} />
      <JsonLd data={grant(o)} />
      <header className="mt-4 max-w-[60rem]">
        <h1 className="text-[clamp(2rem,5vw,3.75rem)]">{o.name}</h1>
        <p className="mt-3 text-lg text-muted">{o.provider}</p>
        <p className="mt-4 max-w-[60ch] text-xl">{o.summary}</p>
        <ShortAnswer text={awardAnswer(o, process.env.BUILD_DAY ?? null)} name={o.name} path={`/opportunity/${o.id}/`} sources={o.sources} />
      </header>
      {o.status !== "active" && <p className="mt-5 rounded-lg bg-rose px-4 py-3 font-semibold text-on-tint">{o.status === "ended" ? "This scheme has ended." : "This scheme is paused."}</p>}
      {!official && <p className="mt-5 max-w-[60ch] rounded-lg bg-butter px-4 py-3 text-on-tint">We could not read the official page, so these details come from secondary sources. Confirm them before you apply.</p>}

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_21rem]">
        <div className="grid gap-9">
          <section>
            <h2 className="text-2xl">What you get</h2>
            <p className="mt-2 text-lg font-semibold">{FUNDING_LABEL[o.funding]}</p>
            {o.stipend && <div className="mt-2 flex flex-wrap items-center justify-between gap-3"><p>Living allowance: <MoneyText money={o.stipend} /></p><CurrencySelect /></div>}
            {o.covers.length > 0 ? <ul className="mt-3 grid list-disc gap-x-10 gap-y-1 pl-5 sm:grid-cols-2">{o.covers.map((c) => <li key={c}>{c}</li>)}</ul> : <p className="mt-2 text-muted">We could not confirm what the award covers.</p>}
          </section>
          <section>
            <h2 className="text-2xl">Who can apply</h2>
            {e.note && <p className="mt-2 max-w-[65ch]">{e.note}</p>}
            {!e.note && e.mode === "open" && !barred.length && <p className="mt-2">Open to any nationality.</p>}
            {barred.length > 0 && <p className="mt-2 max-w-[65ch]">Not open to citizens of {barred.join(", ")}.</p>}
            {e.countries.length > 0 && (
              <details className="mt-3" open={e.countries.length <= 12}>
                <summary className="min-h-9 font-semibold">{e.mode === "listed" ? "Published country list" : "Countries we know are included"} ({e.countries.length})</summary>
                <p className="mt-1 max-w-[70ch] leading-7">{e.countries.map(placeName).sort().join(", ")}</p>
              </details>
            )}
            {o.hosts !== "ANY" && o.hosts.every((h) => pauseAt(h)) && <p className="mt-3 max-w-[65ch] text-sm text-muted">{o.hosts[0] === "GB" ? "The UK" : "The US"} has paused new student visas for some nationalities. <Link className="link" href="/guides/student-visa-pauses">Check the list</Link>.</p>}
            {o.requirements.length > 0 && <ul className="mt-3 grid list-disc gap-1.5 pl-5">{o.requirements.map((r) => <li key={r}>{r}</li>)}</ul>}
          </section>
          {o.documents.length > 0 && (
            <section>
              <h2 className="text-2xl">Documents to prepare</h2>
              <ul className="mt-3 grid list-disc gap-1.5 pl-5">{o.documents.map((d) => <li key={d}>{d}</li>)}</ul>
              <p className="mt-3 text-muted">These are the ones our sources name. The application form has the full list.</p>
            </section>
          )}
          {o.steps.length > 0 && (
            <section>
              <h2 className="text-2xl">How to apply</h2>
              <ol className="mt-3 grid list-decimal gap-2 pl-5">{o.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            </section>
          )}
          <section>
            <h2 className="mb-3 text-2xl">Sources</h2>
            <Sources sources={o.sources} />
          </section>
        </div>

        <aside className="order-first grid gap-5 lg:order-none rounded-xl bg-sunk p-5 lg:sticky lg:top-20">
          <PersonalMatch o={o} />
          <dl className="grid gap-3 border-t-[1.5px] border-line pt-4">
            <div><dt className="text-sm text-muted">Deadline</dt><dd className="text-lg"><DeadlineText o={o} /></dd><dd className="text-sm">{o.deadline.text}</dd></div>
            <div><dt className="text-sm text-muted">Level</dt><dd>{o.levels.map((l) => LEVEL_LABEL[l]).join(", ")}</dd></div>
            {o.fields.length > 0 && <div><dt className="text-sm text-muted">Fields</dt><dd>{o.fields.join(", ")}</dd></div>}
            <div><dt className="text-sm text-muted">Offered by</dt><dd>{TYPE_LABEL[o.type]}</dd></div>
            {university && <div><dt className="text-sm text-muted">University</dt><dd><Link className="link" href={`/university/${university.id}`}>{university.name}</Link></dd></div>}
            <div>
              <dt className="text-sm text-muted">Study in</dt>
              <dd>{hosts ? hosts.map((h, i) => <span key={h}>{i > 0 && ", "}<Link className="link" href={`/country/${placeByCode(h)?.slug}`}>{flag(h)} {placeName(h)}</Link></span>) : "Several countries. The official page lists them."}</dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <a className="btn btn-main flex-1" href={o.url} target="_blank" rel="noreferrer">Open official page</a>
            <SaveButton id={o.id} name={o.name} />
          </div>
          <AwardActions o={{ ...o, requirements: [], documents: [], steps: [] }} />
        </aside>
      </div>
      {similar.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-2xl">Similar awards</h2>
          <ul className="grid gap-x-10 sm:grid-cols-2">
            {similar.map((s) => (
              <li key={s.id} className="border-t-[1.5px] border-line py-4">
                <p className="text-sm text-muted"><Hosts o={s} /></p>
                <Link href={`/opportunity/${s.id}`} className="text-lg font-semibold underline-offset-4 hover:underline">{s.name}</Link>
                <p className="text-sm">{FUNDING_LABEL[s.funding]}. <DeadlineText o={{ ...s, requirements: [], documents: [], steps: [] }} /></p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {lists.length > 0 && <section className="mt-12"><h2 className="mb-4 text-2xl">Compare more in these lists</h2><ListLinks lists={lists} /></section>}
      <section className="mt-14">
        <h2 className="mb-4 text-2xl">Before you apply</h2>
        {o.status === "active" && <p className="mb-4">Stuck? <Link className="link font-semibold" href={`/help?award=${encodeURIComponent(o.name)}`}>Ask us for help with this application</Link></p>}
        {research && <p className="mb-4"><Link className="link font-semibold" href={professors.href}>{professors.label}</Link></p>}
        <RelatedGuides ids={research ? ["email-a-professor", "motivation-letter", "recommendation-letter", "scholarships-without-ielts"] : ["motivation-letter", "recommendation-letter", "scholarships-without-ielts", "cost-to-study-abroad"]} />
      </section>
      <div className="mt-14"><Support /></div>
    </article>
  );
}
