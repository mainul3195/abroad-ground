import type { Metadata } from "next";
import Link from "next/link";
import { comments, countryFacts, opportunities, rates, universities } from "@/lib/data";
import { placeByCode, PLACES } from "@/lib/places";

export const metadata: Metadata = { title: "Where this data comes from", description: "How we check scholarships, fees and visa rules, which sources we use, and what we could not confirm." };

export default function DataPage() {
  const official = opportunities.filter((o) => o.sources.some((s) => s.kind === "official")).length;
  const facts = [...countryFacts.values()];
  return (
    <div className="wrap [&>*]:max-w-[56rem] pt-6">
      <h1 className="text-[clamp(1.9rem,4vw,3rem)]">Where this data comes from</h1>
      <div className="mt-6 grid gap-4 text-lg">
        <p>Each opportunity and country page lists its sources and the day we checked them. When we could not confirm something, the page says so.</p>
        <ul className="grid list-disc gap-2 pl-6">
          <li>{opportunities.length} opportunities, {official} of them backed by an official page. The rest rest on secondary sources and carry a warning.</li>
          <li>{facts.length} of {PLACES.length} countries and territories have cost or visa facts.</li>
          <li>{universities.length} universities and {comments.length} student experiences.</li>
        </ul>
        <p>This is not every scholarship in the world. A country with nothing listed is one we have not covered, not one without funding.</p>
        <h2 className="mt-4 text-2xl">How matching works</h2>
        <p>“Open to you” means the published rules include your nationality. “Check first” means the rules limit nationality and we could not confirm the full list. We match on nationality only, so age, grades, residence and language rules still apply.</p>
        <h2 className="mt-4 text-2xl">Student experiences</h2>
        <p>We summarise them in our own words, leave out names and link to the original. Many were published by scholarship providers, so they lean positive.</p>
        <h2 className="mt-4 text-2xl">Weather</h2>
        <p>Each university page shows the average year in its city, from daily records for 2001 to 2025. These data were obtained from the <a className="link" href="https://power.larc.nasa.gov/" target="_blank" rel="noreferrer">NASA Langley Research Center POWER project</a>, funded through the NASA Earth Science Division (Daily API, read in December 2026). We correct temperatures for the height of the city. Against official averages for 183 cities from the <a className="link" href="https://worldweather.wmo.int/" target="_blank" rel="noreferrer">World Meteorological Organization</a>, monthly averages differ by about 1°C. For ten cities with difficult terrain we use the official highs and lows instead.</p>
        <p>We count seasons by temperature and rain, not by the calendar. The landscapes are our own drawings, not photos of the campus.</p>
        <p>“Right now” asks <a className="link" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (<a className="link" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>) for the weather in that city, and only after you press it. The request carries the position of the city, not yours. As with any website, that service can see your internet address.</p>
        <h2 className="mt-4 text-2xl">Exchange rates</h2>
        <p><a className="link" href={rates.source} target="_blank" rel="noreferrer">Rates by Exchange Rate API</a>, dated {rates.date.slice(5, 16)}. Conversions are estimates.</p>
        <h2 className="mt-4 text-2xl">Visitor counts</h2>
        <p>We count visits with <a className="link" href="https://www.cloudflare.com/web-analytics/" target="_blank" rel="noreferrer">Cloudflare Web Analytics</a>. It sets no cookies. It tells us which pages are read, from which countries and on what kind of device, but not what you search for or the nationality you choose.</p>
        <h2 className="mt-4 text-2xl">What we could not confirm</h2>
        <ul className="text-base">
          {facts.filter((f) => f.gaps.length).map((f) => { const p = placeByCode(f.code)!; return (
            <li key={f.code} className="border-t-[1.5px] border-line py-2.5"><Link className="font-semibold underline-offset-4 hover:underline" href={`/country/${p.slug}`}>{p.name}</Link>: {f.gaps.join("; ")}</li>
          ); })}
        </ul>
      </div>
    </div>
  );
}
