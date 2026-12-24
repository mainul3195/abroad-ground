"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { isHostedBy, matchPassport } from "@/lib/match";
import { flag, placeByCode, placeName } from "@/lib/places";
import type { Country, Opportunity } from "@/lib/schema";
import { usePrefs } from "@/lib/store";
import { PlacePicker } from "./PlacePicker";
import { WithSearchParams, type Params } from "./WithSearchParams";
import { CurrencySelect, MoneyText } from "./RatesProvider";

const MAX = 4;

type Props = { facts: Record<string, Country>; opportunities: Opportunity[] };
export const Compare = (props: Props) => <WithSearchParams>{(params) => <View {...props} params={params} />}</WithSearchParams>;

function View({ facts, opportunities, params }: Props & { params: Params }) {
  const { prefs } = usePrefs();
  const fromUrl = params.get("c");
  const codes = [...new Set((fromUrl ?? prefs.targets.join(",")).split(",").filter((c) => placeByCode(c)))].slice(0, MAX);
  const set = (next: string[]) => window.history.replaceState(null, "", `?c=${next.join(",")}`);
  const { passport } = prefs;

  const missing = <span className="text-muted">Not confirmed</span>;
  const rows: [string, (c: string, f?: Country) => ReactNode][] = [
    [passport ? `Funding for citizens of ${placeName(passport)}` : "Funding recorded", (c) => {
      const list = opportunities.filter((o) => o.status === "active" && o.hosts !== "ANY" && isHostedBy(o, c) && (!passport || matchPassport(o, passport, placeName(passport)).verdict !== "no"));
      return list.length ? <ul className="grid gap-1.5">{list.slice(0, 6).map((o) => <li key={o.id}><Link className="link" href={`/opportunity/${o.id}`}>{o.name}</Link></li>)}{list.length > 6 && <li>and {list.length - 6} more</li>}</ul> : <span className="text-muted">None recorded</span>;
    }],
    ["Tuition", (_, f) => f?.tuition.length ? <ul className="grid gap-2">{f.tuition.map((t) => <li key={t.label}><span className="block text-sm">{t.label}</span><MoneyText money={t.amount} /></li>)}</ul> : missing],
    ["Living costs", (_, f) => f?.living ? <MoneyText money={f.living} /> : missing],
    ["Funds you must show", (_, f) => f?.proofOfFunds ? <MoneyText money={f.proofOfFunds} /> : missing],
    ["Visa fee", (_, f) => f?.visaFee ? <MoneyText money={f.visaFee} /> : missing],
    ["Work while studying", (_, f) => f?.workRights ?? missing],
    ["After you graduate", (_, f) => f?.postStudy ?? missing],
  ];

  return (
    <div className="wrap pt-6">
      <h1 className="text-[clamp(1.9rem,4vw,3rem)]">Compare countries to study in</h1>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div className="w-full max-w-xl"><PlacePicker multiple max={MAX} label="Countries to compare" placeholder="Add a country" value={codes} onChange={set} /></div>
        <CurrencySelect />
      </div>
      {codes.length ? (
        <div className="mt-8 overflow-x-auto pb-4" tabIndex={0} role="region" aria-label="Comparison table">
          <table className="w-full table-fixed border-collapse text-left align-top" style={{ minWidth: `${9 + codes.length * 14}rem` }}>
            <colgroup><col className="w-36" />{codes.map((c) => <col key={c} />)}</colgroup>
            <thead>
              <tr><td />{codes.map((c) => <th key={c} scope="col" className="px-3 pb-3 text-xl [font-stretch:112%]"><Link href={`/country/${placeByCode(c)!.slug}`} className="underline-offset-4 hover:underline">{flag(c)} {placeName(c)}</Link></th>)}</tr>
            </thead>
            <tbody>
              {rows.map(([label, cell]) => (
                <tr key={label} className="border-t-[1.5px] border-line align-top">
                  <th scope="row" className="py-3.5 pr-3 font-semibold">{label}</th>
                  {codes.map((c) => <td key={c} className="px-3 py-3.5">{cell(c, facts[c])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-10 max-w-[55ch] text-lg">Add two or more countries to see their funding, fees, visa rules and work rights side by side.</p>
      )}
    </div>
  );
}
