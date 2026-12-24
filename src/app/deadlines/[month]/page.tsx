import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AwardTable } from "@/components/AwardTable";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { RelatedGuides } from "@/components/RelatedGuides";
import { Support } from "@/components/Support";
import { opportunities } from "@/lib/data";
import { closingIn, deadlineMonths, ENOUGH_DEADLINES, fromNow, yearOf } from "@/lib/deadlines";
import { after } from "@/lib/lists";
import { describe, itemList, pageTitle, plural, sharePicture } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => deadlineMonths.map(({ slug }) => ({ month: slug }));
type Props = { params: Promise<{ month: string }> };

const today = process.env.BUILD_DAY!;
async function read({ params }: Props) {
  const { month: slug } = await params;
  const month = deadlineMonths.find((m) => m.slug === slug);
  return month && { ...month, year: yearOf(month.month, today), awards: closingIn(opportunities, month.month, today) };
}

function intro({ name, year, awards }: NonNullable<Awaited<ReturnType<typeof read>>>) {
  if (!awards.length) return `We have not found an award that closes in ${name} ${year} yet.`;
  const sure = awards.filter((o) => o.deadline.status === "confirmed").length;
  const full = awards.filter((o) => o.funding === "full").length;
  return `${plural(awards.length, "scholarship")} we track ${awards.length === 1 ? "closes" : "close"} in ${name} ${year}. ${sure === awards.length ? "Every date is confirmed" : `${sure} of the dates ${sure === 1 ? "is" : "are"} confirmed and the rest follow last year`}.${full ? ` ${full} ${full === 1 ? "gives" : "give"} full funding.` : ""}`;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const m = await read(props);
  if (!m) return {};
  const title = `Scholarships with ${m.name} ${m.year} deadlines`;
  return {
    title: pageTitle(title),
    description: describe(intro(m), "See funding, level and who can apply."),
    ...sharePicture(`deadlines-${m.slug}`, title),
    ...(m.awards.length < ENOUGH_DEADLINES && { robots: { index: false, follow: true } }),
  };
}

export default async function MonthPage(props: Props) {
  const m = await read(props);
  if (!m) notFound();
  const heading = `Scholarships with ${m.name} ${m.year} deadlines`;
  return (
    <div className="wrap pt-6">
      <Breadcrumbs trail={[{ name: "Deadlines", path: "/deadlines/" }, { name: `${m.name} ${m.year}`, path: `/deadlines/${m.slug}/` }]} />
      {m.awards.length > 0 && <JsonLd data={itemList(heading, m.awards.map((o) => ({ name: o.name, path: `/opportunity/${o.id}/` })))} />}
      <h1 className="mt-4 max-w-[22ch] text-[clamp(1.9rem,4.6vw,3.4rem)]">{heading}</h1>
      <p className="mt-4 max-w-[62ch] text-lg">{intro(m)}</p>
      <p className="mt-2 max-w-[62ch] text-muted">Referees, embassies and online portals are slowest in the last week. Aim to send everything ten days early.</p>
      {m.awards.length > 0 && <section className="mt-8"><AwardTable awards={m.awards} caption={heading} /></section>}
      <section className="mt-14">
        <h2 className="mb-4 text-2xl">Other months</h2>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">{after(fromNow(today), deadlineMonths.find((x) => x.slug === m.slug)!, 11).map((x) => <li key={x.slug}><Link className="link" href={`/deadlines/${x.slug}`}>{x.name} {yearOf(x.month, today)}</Link></li>)}</ul>
      </section>
      <section className="mt-14"><h2 className="mb-4 text-2xl">Get ready in time</h2><RelatedGuides ids={["motivation-letter", "recommendation-letter"]} /></section>
      <div className="mt-14"><Support /></div>
    </div>
  );
}
