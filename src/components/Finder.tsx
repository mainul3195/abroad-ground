"use client";
import { useMemo, useState } from "react";
import { FUNDING_LABEL, LEVEL_LABEL, TYPE_LABEL } from "@/lib/format";
import { filterOpportunities, type Filters } from "@/lib/match";
import { placeByCode, placeName } from "@/lib/places";
import type { Opportunity } from "@/lib/schema";
import { useMedia, usePrefs, useToday } from "@/lib/store";
import { OpportunityCard } from "./OpportunityCard";
import { PlacePicker } from "./PlacePicker";
import { SearchField } from "./SearchField";
import { WithSearchParams, type Params } from "./WithSearchParams";

const listParam = <T extends string>(value: string | null, allowed: Record<T, string>) =>
  (value ?? "").split(",").filter((v): v is T => Object.hasOwn(allowed, v));

function Choices<T extends string>({ legend, options, value, onChange }: { legend: string; options: Record<T, string>; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{legend}</legend>
      {(Object.entries(options) as [T, string][]).map(([key, label]) => (
        <label key={key} className="flex min-h-9 items-center gap-2.5">
          <input
            type="checkbox"
            className="size-4.5 accent-[var(--sea-deep)]"
            checked={value.includes(key)}
            onChange={(e) => onChange(e.target.checked ? [...value, key] : value.filter((v) => v !== key))}
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

const PAGE = 30;
/** Puts closed rounds last in the prebuilt page too, so the list does not jump once the browser knows the date. */
const BUILD_DAY = process.env.BUILD_DAY ?? null;
type Props = { opportunities: Opportunity[] };
export const Finder = (props: Props) => <WithSearchParams>{(params) => <View {...props} params={params} />}</WithSearchParams>;

function View({ opportunities, params }: Props & { params: Params }) {
  const { prefs, update } = usePrefs();
  const today = useToday();
  const wide = useMedia("(min-width: 64rem)", false);
  const [shown, setShown] = useState(PAGE);
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);

  // The address bar holds the search, so a link reproduces it. Saved nationality fills in when the link has none.
  const raw = params.get("from");
  const filters: Filters = useMemo(
    () => ({
      from: raw === "any" ? null : raw && placeByCode(raw) ? raw : prefs.passport,
      to: (params.get("to") ?? "").split(",").filter((c) => placeByCode(c)),
      levels: listParam(params.get("level"), LEVEL_LABEL),
      funding: listParam(params.get("funding"), FUNDING_LABEL),
      types: listParam(params.get("type"), TYPE_LABEL),
      query: params.get("q") ?? "",
      confirmedOnly: params.get("sure") === "1",
      hideClosed: params.get("open") === "1",
    }),
    [params, raw, prefs.passport],
  );

  function set(change: Partial<Record<"from" | "to" | "level" | "funding" | "type" | "q" | "sure" | "open", string>>) {
    const q = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(change)) {
      if (value) q.set(key, value);
      else q.delete(key);
    }
    window.history.replaceState(null, "", q.size ? `?${q}` : window.location.pathname);
    setCopied(null);
    setShown(PAGE);
  }

  const results = useMemo(() => filterOpportunities(opportunities, filters, placeName, today ?? BUILD_DAY), [opportunities, filters, today]);
  const narrowed = filters.levels.length + filters.funding.length + filters.types.length + (filters.query ? 1 : 0) + (filters.confirmedOnly ? 1 : 0) + (filters.hideClosed ? 1 : 0);
  const sure = results.filter((r) => r.match?.verdict === "yes").length;

  async function copyLink() {
    const url = new URL(window.location.href);
    if (filters.from) url.searchParams.set("from", filters.from);
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <div className="wrap pt-6">
      <h1 className="text-[clamp(1.9rem,4vw,3rem)]">Find scholarships you can apply for</h1>
      <p className="mt-3 max-w-[62ch] text-lg">Set your nationality and destination to see the funding open to you. Each award links to its official page.</p>
      <div className="mt-6 grid items-start gap-4 rounded-xl bg-sunk p-4 sm:p-5 md:grid-cols-2">
        <PlacePicker
          label="Your nationality"
          placeholder="Type a country"
          value={filters.from ? [filters.from] : []}
          onChange={([code]) => { update({ passport: code ?? null }); set({ from: code ?? "any" }); }}
        />
        <PlacePicker
          multiple
          max={8}
          label="Where you want to go"
          placeholder="Anywhere. Add countries to narrow it"
          value={filters.to}
          onChange={(codes) => { update({ targets: codes }); set({ to: codes.join(",") }); }}
        />
      </div>

      <div className="mt-8 grid gap-x-12 gap-y-6 lg:grid-cols-[14.5rem_1fr]">
        <details key={String(wide)} open={wide} className="lg:self-start">
          <summary className="min-h-11 text-lg font-semibold">Filters{narrowed ? ` (${narrowed})` : ""}</summary>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
            <label className="block font-semibold">
              Search
              <SearchField placeholder="Name, field or provider" value={filters.query} onChange={(v) => set({ q: v })} />
            </label>
            <Choices legend="Level" options={LEVEL_LABEL} value={filters.levels} onChange={(v) => set({ level: v.join(",") })} />
            <Choices legend="Funding" options={FUNDING_LABEL} value={filters.funding} onChange={(v) => set({ funding: v.join(",") })} />
            <Choices legend="Who offers it" options={TYPE_LABEL} value={filters.types} onChange={(v) => set({ type: v.join(",") })} />
            <label className="flex min-h-9 items-start gap-2.5">
              <input type="checkbox" className="mt-1 size-4.5 accent-[var(--sea-deep)]" checked={filters.hideClosed} onChange={(e) => set({ open: e.target.checked ? "1" : "" })} />
              Hide rounds that have closed
            </label>
            {filters.from && (
              <label className="flex min-h-9 items-start gap-2.5">
                <input type="checkbox" className="mt-1 size-4.5 accent-[var(--sea-deep)]" checked={filters.confirmedOnly} onChange={(e) => set({ sure: e.target.checked ? "1" : "" })} />
                Only where my nationality is confirmed
              </label>
            )}
          </div>
        </details>

        <section aria-label="Results">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <p aria-live="polite" className="text-lg">
              <strong>{results.length} {results.length === 1 ? "opportunity" : "opportunities"}</strong>
              {filters.from && results.length > 0 && `, ${sure} confirmed open to citizens of ${placeName(filters.from)}`}
            </p>
            <button type="button" className="btn btn-quiet text-sm" onClick={copyLink}>
              <span aria-live="polite">{copied === "yes" ? "Link copied" : copied === "failed" ? "Copy the address bar instead" : "Copy link to this search"}</span>
            </button>
          </div>
          {!filters.from && (
            <p className="mb-4 rounded-lg bg-butter px-4 py-3 text-on-tint">Add your nationality to hide what you cannot apply for.</p>
          )}
          {results.slice(0, shown).map(({ opportunity, match }) => <OpportunityCard key={opportunity.id} o={opportunity} match={match} />)}
          {results.length > shown && <button type="button" className="btn btn-quiet mt-5" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, results.length - shown)} more</button>}
          {!results.length && (
            <div className="border-t-[1.5px] border-line py-8">
              <h2 className="text-xl">Nothing matches all of that</h2>
              <p className="mt-2 max-w-[58ch]">
                {narrowed ? "Try removing a filter, or add another country." : "We have no recorded funding for this combination yet. Try adding another country."}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {narrowed > 0 && <button type="button" className="btn btn-main" onClick={() => set({ level: "", funding: "", type: "", q: "", sure: "", open: "" })}>Remove filters</button>}
                {filters.to.length > 0 && <button type="button" className="btn btn-quiet" onClick={() => { update({ targets: [] }); set({ to: "" }); }}>Search every country</button>}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
