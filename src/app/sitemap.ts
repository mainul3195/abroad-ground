import type { MetadataRoute } from "next";
import { awardLists, countryFacts, hasContent, hasPage, opportunities, universities } from "@/lib/data";
import { closingIn, deadlineMonths, ENOUGH_DEADLINES } from "@/lib/deadlines";
import { GUIDES } from "@/lib/guides";
import { isHostedBy } from "@/lib/match";
import { PLACES } from "@/lib/places";
import { newestCheck, SITE } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const awards = newestCheck(opportunities.flatMap((o) => o.sources));
  return [
    ...["/", "/find/", "/scholarships/", "/professors/", "/rankings/", "/compare/", "/prepare/", "/checklist/", "/tracker/", "/guides/", "/deadlines/", "/data/", "/about/", "/help/"].map((path) => ({ url: SITE + path, lastModified: awards })),
    ...PLACES.filter((p) => hasContent(p.code)).map((p) => ({
      url: `${SITE}/country/${p.slug}/`,
      lastModified: newestCheck([
        ...(countryFacts.get(p.code)?.sources ?? []),
        ...opportunities.filter((o) => o.hosts !== "ANY" && isHostedBy(o, p.code)).flatMap((o) => o.sources),
        ...universities.filter((u) => u.country === p.code).flatMap((u) => u.sources),
      ]),
    })),
    ...deadlineMonths.map((m) => closingIn(opportunities, m.month, process.env.BUILD_DAY!)).flatMap((awards, i) => (awards.length < ENOUGH_DEADLINES ? [] : [{ url: `${SITE}/deadlines/${deadlineMonths[i].slug}/`, lastModified: newestCheck(awards.flatMap((o) => o.sources)) }])),
    ...GUIDES.map((g) => ({ url: `${SITE}/guides/${g.id}/`, lastModified: g.checked })),
    ...awardLists.map((l) => ({ url: `${SITE}/scholarships/${l.slug}/`, lastModified: newestCheck(l.awards.flatMap((o) => o.sources)) })),
    ...universities.filter(hasPage).map((u) => ({ url: `${SITE}/university/${u.id}/`, lastModified: newestCheck([...u.sources, ...opportunities.filter((o) => o.universityId === u.id).flatMap((o) => o.sources)]) })),
    ...opportunities.map((o) => ({ url: `${SITE}/opportunity/${o.id}/`, lastModified: newestCheck(o.sources) })),
  ];
}
