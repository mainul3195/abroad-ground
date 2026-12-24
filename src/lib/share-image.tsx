import "server-only";
import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { awardLists, countryFacts, hasContent, hasPage, opportunities, universities } from "./data";
import { deadlineMonths } from "./deadlines";
import { formatDate, FUNDING_LABEL, LEVEL_LABEL } from "./format";
import { GUIDES } from "./guides";
import { hostsOf } from "./match";
import { placeName, PLACES } from "./places";
import { NAME, plural } from "./seo";

/** The picture that chat apps and social sites show next to a link. One per page, painted while the site is built. */
type Card = { name: string; kicker: string; title: string; facts: string[]; tint: string };

const asset = (file: string) => fs.readFileSync(path.join(process.cwd(), file));
/** Mona Sans, cut to the two styles used here. The second file of each holds accented letters. */
const fonts = (["wide-bold", "semibold"] as const).flatMap((style) => ["", "-ext"].map((part) => ({ name: `${style}${part}`, data: asset(`src/assets/mona-${style}${part}.ttf`), weight: 400 as const, style: "normal" as const })));
const WIDE = "wide-bold, wide-bold-ext";
const TEXT = "semibold, semibold-ext";
const logo = `data:image/png;base64,${asset("src/app/apple-icon.png").toString("base64")}`;
const TINT = { rose: "#f3aaa5", butter: "#f8d26a", leaf: "#9ad8a8", lilac: "#c3b4e6", apricot: "#f5b984" };

export const cards: Card[] = [
  ...opportunities.map((o) => {
    const hosts = hostsOf(o);
    const where = !hosts ? "Several countries" : hosts.length > 2 ? `${hosts.length} countries` : hosts.map(placeName).join(" and ");
    return {
      name: `award-${o.id}`, kicker: `Scholarship. ${where}`, title: o.name, tint: TINT.butter,
      facts: [FUNDING_LABEL[o.funding], o.levels.map((l) => LEVEL_LABEL[l]).slice(0, 3).join(", "), ...(o.deadline.date && o.deadline.status === "confirmed" ? [`Deadline ${formatDate(o.deadline.date)}`] : [])],
    };
  }),
  ...PLACES.filter((p) => hasContent(p.code)).map((p) => {
    const awards = opportunities.filter((o) => o.status === "active" && hostsOf(o)?.includes(p.code)).length;
    const places = universities.filter((u) => u.country === p.code).length;
    return { name: `country-${p.slug}`, kicker: "Study abroad", title: `Study in ${p.name}`, tint: TINT.leaf, facts: [awards && plural(awards, "scholarship"), places && plural(places, "university", "universities"), countryFacts.has(p.code) && "Costs and visa rules"].filter((x): x is string => !!x) };
  }),
  ...awardLists.map((l) => ({ name: `list-${l.slug}`, kicker: "Scholarship list", title: l.heading, tint: TINT.apricot, facts: [plural(l.awards.length, "award"), "Funding and deadlines compared"] })),
  ...universities.filter(hasPage).map((u) => ({ name: `university-${u.id}`, kicker: `University. ${placeName(u.country)}`, title: u.name, tint: TINT.lilac, facts: [u.tuition && "Fees", opportunities.some((o) => o.universityId === u.id && o.status === "active") && "Scholarships", "Professors by topic"].filter((x): x is string => !!x) })),
  ...GUIDES.map((g) => ({ name: `guide-${g.id}`, kicker: "Study abroad guide", title: g.title, tint: TINT.rose, facts: ["Free to read"] })),
  ...deadlineMonths.map((m) => ({ name: `deadlines-${m.slug}`, kicker: "Scholarship deadlines", title: `Scholarships that close in ${m.name}`, tint: TINT.rose, facts: ["Every award links to its official page"] })),
];

export const cardNamed = (name: string) => cards.find((c) => c.name === name);

export function paint({ kicker, title, facts, tint }: Card) {
  const size = title.length > 70 ? 56 : title.length > 42 ? 68 : 84;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#f5f5f7", color: "#1d1d1f", fontFamily: TEXT }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: "56px 40px 52px 64px" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 32, color: "#5f6066" }}>{kicker}</div>
            <div style={{ display: "flex", marginTop: 20, fontFamily: WIDE, fontSize: size, lineHeight: 1.08, letterSpacing: "-0.02em" }}>{title}</div>
            <div style={{ display: "flex", flexWrap: "wrap", marginTop: 32 }}>
              {facts.map((f) => <div key={f} style={{ display: "flex", background: "#ffffff", borderRadius: 99, padding: "10px 26px", fontSize: 30, marginRight: 14, marginBottom: 14 }}>{f}</div>)}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", fontFamily: WIDE, fontSize: 32 }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn into a picture, not a page */}
            <img src={logo} width={64} height={64} style={{ borderRadius: 14, marginRight: 18 }} />
            {NAME}
          </div>
        </div>
        <div style={{ display: "flex", width: 72, background: tint }} />
      </div>
    ),
    { width: 1200, height: 630, fonts },
  );
}
