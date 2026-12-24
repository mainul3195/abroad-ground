import type { MetadataRoute } from "next";
import { countryFacts, hasContent, opportunities, universities } from "@/lib/data";
import { isHostedBy } from "@/lib/match";
import { PLACES } from "@/lib/places";
import type { Source } from "@/lib/schema";
import { SITE } from "@/lib/seo";

export const dynamic = "force-static";

/** The newest day we checked a source. Search engines ignore dates that change on every build. */
const newest = (sources: { checked: Source["checked"] }[]) => sources.map((s) => s.checked).sort().at(-1);

export default function sitemap(): MetadataRoute.Sitemap {
  const awards = newest(opportunities.flatMap((o) => o.sources));
  return [
    ...["/", "/find/", "/professors/", "/rankings/", "/compare/", "/prepare/", "/checklist/", "/data/"].map((path) => ({ url: SITE + path, lastModified: awards })),
    ...PLACES.filter((p) => hasContent(p.code)).map((p) => ({
      url: `${SITE}/country/${p.slug}/`,
      lastModified: newest([
        ...(countryFacts.get(p.code)?.sources ?? []),
        ...opportunities.filter((o) => o.hosts !== "ANY" && isHostedBy(o, p.code)).flatMap((o) => o.sources),
        ...universities.filter((u) => u.country === p.code).flatMap((u) => u.sources),
      ]),
    })),
    ...opportunities.map((o) => ({ url: `${SITE}/opportunity/${o.id}/`, lastModified: newest(o.sources) })),
  ];
}
