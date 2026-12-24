"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatDate } from "@/lib/format";
import { flag, placeByCode, placeName } from "@/lib/places";
import { rankedIds } from "@/lib/rankings";
import type { Rankings, University } from "@/lib/schema";
import { PlacePicker } from "./PlacePicker";
import { SearchField } from "./SearchField";
import { WithSearchParams, type Params } from "./WithSearchParams";

type Row = Pick<University, "id" | "name" | "country" | "city" | "url"> & { page: boolean };
type Source = Rankings["sources"][number];
const PAGE = 50;
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** The publisher's own page. The sandbox stops it from taking over this tab. */
function Original({ source }: { source: Source }) {
  return (
    <iframe
      key={source.id}
      src={source.url}
      title={`${source.full} ${source.edition}, on the publisher's website`}
      loading="lazy"
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
      className="h-[80svh] min-h-[32rem] w-full rounded-xl border border-line bg-surface"
    />
  );
}

type Props = { rankings: Rankings; universities: Row[]; awards: Record<string, { id: string; name: string }[]> };
export const UniversityRankings = (props: Props) => <WithSearchParams>{(params) => <View {...props} params={params} />}</WithSearchParams>;

function View({ rankings, universities, awards, params }: Props & { params: Params }) {
  const { sources, ranks } = rankings;
  const source = sources.find((s) => s.id === params.get("by")) ?? sources[0];
  const others = sources.filter((s) => s.table && s.id !== source.id);
  const query = params.get("q") ?? "";
  const countries = useMemo(() => (params.get("to") ?? "").split(",").filter((c) => placeByCode(c)), [params]);
  const [shown, setShown] = useState(PAGE);
  const [original, setOriginal] = useState(false);

  function set(key: "by" | "to" | "q", value: string) {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
    setShown(PAGE);
    if (key === "by") setOriginal(false);
  }

  const byId = useMemo(() => new Map(universities.map((u) => [u.id, u])), [universities]);
  const matching = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    return universities.filter((u) => {
      const text = fold(`${u.name} ${u.city} ${placeName(u.country)}`);
      return (!countries.length || countries.includes(u.country)) && words.every((w) => text.includes(w));
    });
  }, [universities, countries, query]);
  const rows = useMemo(() => {
    const keep = new Set(matching.map((u) => u.id));
    return rankedIds(ranks, source.id).filter((id) => keep.has(id)).map((id) => byId.get(id)!);
  }, [matching, ranks, source.id, byId]);
  const unranked = matching.length - rows.length;

  return (
    <div className="wrap pt-6">
      <h1 className="text-[clamp(1.9rem,4vw,3rem)]">University rankings</h1>
      <p className="mt-3 max-w-[62ch] text-lg">No list is right for everyone. Pick the one that measures what matters to you, then check your own course and its funding.</p>

      <div role="group" aria-label="Ranking" className="segments mt-6">
        {sources.map((s) => <button key={s.id} type="button" aria-pressed={s.id === source.id} onClick={() => set("by", s.id)}>{s.name}</button>)}
      </div>

      <section aria-live="polite" className="mt-5 grid gap-x-12 gap-y-4 rounded-xl bg-sunk p-5 sm:p-6 md:grid-cols-[1.1fr_1fr]">
        <div>
          <h2 className="text-xl">{source.full} {source.edition}</h2>
          <p className="mt-2 text-lg"><strong>Choose this if:</strong> {source.best}</p>
        </div>
        <div>
          <p><strong>What it measures:</strong> {source.measures}</p>
          <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            <a className="link" href={source.url} target="_blank" rel="noreferrer">Full official table</a>
            <a className="link" href={source.method} target="_blank" rel="noreferrer">How it is calculated</a>
          </p>
        </div>
      </section>

      {source.table ? (
        <>
          <div className="mt-8 grid items-start gap-4 md:grid-cols-2">
            <label className="block font-semibold">
              Search
              <SearchField placeholder="University or city" value={query} onChange={(v) => set("q", v)} />
            </label>
            <PlacePicker multiple max={8} label="Countries" placeholder="Anywhere. Add countries to narrow it" value={countries} onChange={(codes) => set("to", codes.join(","))} />
          </div>

          <p aria-live="polite" className="mt-8 text-lg">
            <strong>{rows.length} {rows.length === 1 ? "university" : "universities"}</strong> from our directory, with their world position.
            {unranked > 0 && <span className="text-muted"> {unranked} more {unranked === 1 ? "is" : "are"} not in the {source.name} results we have.</span>}
          </p>

          {rows.length > 0 ? (
            <table className="mt-4 w-full border-collapse text-left">
              <caption className="sr-only">Universities ordered by {source.full} {source.edition}</caption>
              <thead className="text-sm text-muted">
                <tr>
                  <th scope="col" className="w-24 py-2 pr-3 font-semibold text-ink sm:w-32">{source.name}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">University</th>
                  {others.map((s) => <th key={s.id} scope="col" className="w-32 px-2 py-2 font-semibold max-lg:hidden">{s.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, shown).map((u) => {
                  const own = awards[u.id] ?? [];
                  return (
                    <tr key={u.id} className="border-t-[1.5px] border-line align-top">
                      <td className="py-4 pr-3 text-lg font-bold tabular-nums sm:text-2xl">{ranks[u.id][source.id]}</td>
                      <th scope="row" className="py-4 pr-3 font-normal">
                        {u.page
                          ? <Link className="text-lg font-semibold underline-offset-4 hover:underline" href={`/university/${u.id}`}>{u.name}</Link>
                          : <a className="text-lg font-semibold underline-offset-4 hover:underline" href={u.url} target="_blank" rel="noreferrer">{u.name}</a>}
                        <span className="block text-muted"><span aria-hidden>{flag(u.country)}</span> {u.city}, <Link className="underline underline-offset-4" href={`/country/${placeByCode(u.country)?.slug}`}>{placeName(u.country)}</Link></span>
                        {own.length > 0 && (
                          <span className="mt-1 block">
                            Funding: {own.slice(0, 2).map((o, i) => <span key={o.id}>{i > 0 && ", "}<Link className="link" href={`/opportunity/${o.id}`}>{o.name}</Link></span>)}
                            {own.length > 2 && ` and ${own.length - 2} more`}
                          </span>
                        )}
                        <span className="mt-1 block text-sm text-muted lg:hidden">{others.filter((s) => ranks[u.id][s.id]).map((s) => `${s.name} ${ranks[u.id][s.id]}`).join(", ")}</span>
                      </th>
                      {others.map((s) => <td key={s.id} className="px-2 py-4 tabular-nums max-lg:hidden">{ranks[u.id][s.id] ?? <span className="text-muted">Not listed</span>}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="mt-4 border-t-[1.5px] border-line py-6">Nothing matches. Try another spelling, or remove a country.</p>
          )}
          {rows.length > shown && <button type="button" className="btn btn-quiet mt-5" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, rows.length - shown)} more</button>}

          {source.frame && (
            <div className="mt-10">
              <button type="button" className="btn btn-quiet" aria-expanded={original} onClick={() => setOriginal(!original)}>{original ? "Hide" : "Show"} the original {source.name} table</button>
              {original && <div className="mt-4"><Original source={source} /></div>}
            </div>
          )}
        </>
      ) : (
        <div className="mt-8">
          <p className="mb-4 max-w-[70ch]">This is {source.publisher}&apos;s own page. It may ask about cookies. If it stays empty, <a className="link" href={source.url} target="_blank" rel="noreferrer">open it in a new tab</a>.</p>
          <Original source={source} />
        </div>
      )}

      <section className="mt-16 border-t-[1.5px] border-line pt-8">
        <h2 className="text-2xl">Sources</h2>
        <p className="mt-2 max-w-[70ch]">The rankings belong to their publishers. A sign like =22 is a tie, and 101-150 is a band. Read on {formatDate(rankings.checked)}.</p>
        <ul className="mt-4 grid gap-3 text-sm">
          {sources.map((s) => (
            <li key={s.id}><a className="link font-medium" href={s.url} target="_blank" rel="noreferrer">{s.full} {s.edition}</a><span className="block text-muted">{s.notice}</span></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
