import { climateAnswer, MONTHS, packing, SEASON, seasonCounts, seasons } from "@/lib/climate";
import type { Climate, Sight } from "@/lib/schema";

const n = (x: number) => String(Math.round(x) || 0).replace("-", "−");

/** The year in words and figures, for reading, for search and for anyone who cannot see the scene. */
export function YearWeather({ city, climate, sight }: { city: string; climate: Climate; sight?: Sight }) {
  const year = seasons(climate), counts = seasonCounts(climate), bring = packing(climate);
  return (
    <section id="weather" className="mt-14 scroll-mt-20">
      <h2 className="text-2xl">Weather in {city} through the year</h2>
      <p className="mt-3 max-w-[65ch]">{climateAnswer(city, climate)}</p>
      {sight && <p className="mt-2 max-w-[65ch]">{sight.text} (<a className="link" href={sight.source.url} target="_blank" rel="noreferrer">{sight.source.title}</a>).</p>}
      <ul className="mt-6 grid max-w-[62rem] sm:[--full:100%] gap-1 max-sm:gap-2.5 sm:flex" aria-label="Months of each season">
        {counts.map(({ season, months }) => (
          <li key={season} style={{ flexGrow: months, flexBasis: 0 }} className="sm:min-w-[5.5rem]">
            <span aria-hidden className="block h-3 rounded-full max-sm:mb-1" style={{ background: SEASON[season].color, width: `var(--full, ${(months / 12) * 100}%)` }} />
            <span className="text-2xl font-bold tabular-nums sm:mt-2 sm:block">{months}</span>{" "}
            <span className="text-sm font-semibold leading-snug sm:block">{SEASON[season].name}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 max-w-[65ch] text-sm text-muted">Months, counted by temperature and rain rather than by the calendar. {counts.map(({ season }) => `${SEASON[season].name}: ${SEASON[season].means}.`).join(" ")}</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <table className="w-full border-collapse text-left tabular-nums">
          <caption className="mb-2 text-left font-semibold">Average month in {city}</caption>
          <thead className="text-sm text-muted">
            <tr><th scope="col" className="py-2 pr-2 font-semibold">Month</th><th scope="col" className="py-2 pr-2 font-semibold">Low</th><th scope="col" className="py-2 pr-2 font-semibold">High</th><th scope="col" className="py-2 pr-2 font-semibold">Rainy days</th><th scope="col" className="py-2 font-semibold">Snow days</th></tr>
          </thead>
          <tbody>
            {MONTHS.map((name, i) => (
              <tr key={name} className="border-t-[1.5px] border-line">
                <th scope="row" className="py-2 pr-2 font-semibold"><span aria-hidden className="mr-2 inline-block size-2.5 rounded-full" style={{ background: SEASON[year[i]].color }} />{name}</th>
                <td className="py-2 pr-2">{n(climate.lo[i])}°C</td><td className="py-2 pr-2">{n(climate.hi[i])}°C</td><td className="py-2 pr-2">{n(climate.wet[i])}</td><td className="py-2">{n(climate.snow[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div>
          <h3 className="text-xl">What to bring</h3>
          <ul className="mt-3 grid list-disc gap-2 pl-5">{bring.map((b) => <li key={b}>{b}</li>)}</ul>
          <p className="mt-6 text-sm text-muted">
            Averages for 2001 to 2025, usually within about 1°C of official city figures. {climate.wmo && <>Highs and lows come from the city’s weather service through the <a className="link" href="https://worldweather.wmo.int/" target="_blank" rel="noreferrer">World Meteorological Organization</a>. </>}{climate.wmo ? "The rest was" : "Data"} obtained from the <a className="link" href="https://power.larc.nasa.gov/" target="_blank" rel="noreferrer">NASA Langley Research Center POWER project</a>, funded through the NASA Earth Science Division. Single years can be much colder, hotter or wetter.
          </p>
        </div>
      </div>
    </section>
  );
}
