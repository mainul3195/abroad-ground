import type { Level, Money, Opportunity, Source } from "./schema";
import { formatDate } from "./format";
import { hostsOf } from "./match";
import { inPlace } from "./places";

export const SITE = "https://abroadground.com";
export const NAME = "Abroad Ground";
export const CONTACT = "support@abroadground.com";
export const SUPPORT_URL = "https://www.supportkori.com/ammelid";

/** Results cut titles at about 60 characters, so the site name goes only where it fits. */
export const pageTitle = (title: string) => ({ absolute: `${title} | ${NAME}`.length <= 62 ? `${title} | ${NAME}` : title });

/** What chat apps show for a link: the page's own picture from /share instead of the general one. */
export const sharePicture = (name: string, alt: string) => {
  const images = [{ url: `${SITE}/share/${name}.png`, width: 1200, height: 630, alt }];
  return { openGraph: { type: "website" as const, siteName: NAME, locale: "en_GB", url: "./", images }, twitter: { card: "summary_large_image" as const, images } };
};

/** Joins whole sentences until the length that results show. */
export function describe(...sentences: (string | false | undefined)[]) {
  let text = "";
  for (const s of sentences) if (s && (!text || text.length + s.length < 160)) text += `${text && " "}${s}`;
  return text;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function opportunityTitle(o: Opportunity) {
  const long = `${o.name}: eligibility and deadline`;
  return pageTitle(long.length <= 65 ? long : o.name);
}

const FUNDS: Record<Opportunity["funding"], string> = { full: "Full funding", partial: "Partial funding", tuition: "Tuition funding", varies: "Funding" };
const STUDY: Record<Level, string> = { bachelor: "bachelor's", master: "master's", phd: "PhD", research: "research stays", short: "short courses" };
const list = new Intl.ListFormat("en-GB");

export function opportunityDescription(o: Opportunity) {
  const hosts = hostsOf(o);
  const where = hosts?.length === 1 ? ` in ${inPlace(hosts[0])}` : "";
  const { date, status } = o.deadline;
  return describe(
    o.summary,
    `${FUNDS[o.funding]} for ${list.format(o.levels.map((l) => STUDY[l]))}${where}.`,
    date !== undefined && status === "confirmed" && `Deadline ${formatDate(date)}.`,
    "See who can apply, with official sources.",
  );
}

/** The newest day we checked any of these sources. */
export const newestCheck = (sources: Pick<Source, "checked">[]) => sources.map((s) => s.checked).sort().at(-1);

export const itemList = (name: string, items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name,
  numberOfItems: items.length,
  itemListElement: items.map((i, n) => ({ "@type": "ListItem", position: n + 1, name: i.name, url: SITE + i.path })),
});

export const article = (a: { title: string; summary: string; checked: string; path: string }) => ({
  "@context": "https://schema.org",
  "@type": "Article",
  headline: a.title,
  description: a.summary,
  dateModified: a.checked,
  mainEntityOfPage: SITE + a.path,
  image: `${SITE}/opengraph-image.png`,
  author: { "@type": "Organization", name: NAME, url: `${SITE}/` },
  publisher: { "@id": `${SITE}/#organization` },
});

export const webPage = (p: { name: string; path: string; description: string; checked?: string }) => ({
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: p.name,
  url: SITE + p.path,
  description: p.description,
  ...(p.checked && { dateModified: p.checked }),
  isPartOf: { "@id": `${SITE}/#website` },
  publisher: { "@id": `${SITE}/#organization` },
});

export type Crumb = { name: string; path: string };
export const breadcrumbs = (trail: Crumb[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: SITE + c.path })),
});

export const site = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE}/#organization`, name: NAME, url: `${SITE}/`, logo: `${SITE}/apple-icon.png`, description: "A free website that helps people of any nationality find scholarships, costs, visa rules and professors for studying abroad.", email: CONTACT },
    { "@type": "WebSite", "@id": `${SITE}/#website`, name: NAME, alternateName: "abroadground.com", url: `${SITE}/`, publisher: { "@id": `${SITE}/#organization` } },
  ],
};

export function grant(o: Opportunity) {
  const amount = (m: Money) => ({ "@type": "MonetaryAmount", currency: m.currency, minValue: m.min, maxValue: m.max ?? m.min });
  return {
    "@context": "https://schema.org",
    "@type": "MonetaryGrant",
    name: o.name,
    description: o.summary,
    url: `${SITE}/opportunity/${o.id}/`,
    sameAs: o.url,
    funder: { "@type": "Organization", name: o.provider },
    ...(o.stipend && { amount: amount(o.stipend) }),
  };
}
