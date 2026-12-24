"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { convert } from "@/lib/format";
import { flag, placeByCode, placeName } from "@/lib/places";
import { usePrefs } from "@/lib/store";
import { CurrencySelect, useRates } from "../RatesProvider";

export type MonthlyCost = { code: string; min: number; max: number; currency: string };

const PHONE_ROWS = 10;

/** Everything is placed on one US dollar scale, then labelled in the visitor's currency. */
export function CostSlider({ costs }: { costs: MonthlyCost[] }) {
  const id = useId();
  const { rates } = useRates();
  const { prefs: { currency } } = usePrefs();
  const [budget, setBudget] = useState(1000);
  const rows = costs
    .map((c) => ({ ...c, lo: convert(c.min, c.currency, "USD", rates) ?? 0, hi: convert(c.max, c.currency, "USD", rates) ?? 0 }))
    .sort((a, b) => a.lo - b.lo);
  const [all, setAll] = useState(false);
  const top = 2200;
  const show = (usd: number) => {
    const n = convert(usd, "USD", currency, rates) ?? usd;
    const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 2);
    return `${currency} ${(Math.round(n / step) * step).toLocaleString("en")}`;
  };
  const within = rows.filter((r) => r.lo <= budget).length;

  return (
    <section className="bg-surface py-14 sm:py-28">
      <div className="wrap">
        <div className="mx-auto max-w-[46rem] text-center">
          <h2 className="display">How far does your money go?</h2>
          <p className="mt-4 text-lg text-muted">Move the slider to what you can spend a month, before tuition.</p>
        </div>
        <div className="mx-auto mt-10 max-w-[56rem]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <label htmlFor={id} className="text-[clamp(1.6rem,4vw,2.6rem)] font-bold leading-none [font-stretch:112%]">{show(budget)} <span className="text-lg font-normal text-muted">a month</span></label>
            <CurrencySelect />
          </div>
          <input id={id} type="range" min={200} max={top} step={25} value={budget} aria-valuetext={`${show(budget)} a month`} onChange={(e) => setBudget(Number(e.target.value))} className="slider mt-5" style={{ "--at": `${((budget - 200) / (top - 200)) * 100}%` } as React.CSSProperties} />
          <p aria-live="polite" className="mt-4 text-lg"><strong>{within} of {rows.length}</strong> countries start within that.</p>
          <ul className="mt-5 grid gap-x-12 sm:grid-cols-2">
            {rows.map((r, i) => {
              const ok = r.lo <= budget;
              return (
                <li key={r.code} className={!all && i >= PHONE_ROWS ? "max-sm:hidden" : ""}>
                  <Link href={`/country/${placeByCode(r.code)?.slug}#facts`} className="grid min-h-12 grid-cols-[8.5rem_1fr] items-center gap-3 rounded-lg px-2 hover:bg-paper">
                    <span className={`font-medium transition-colors ${ok ? "" : "text-muted"}`}><span aria-hidden>{flag(r.code)}</span> {placeName(r.code)}</span>
                    <span className="relative h-7 rounded-md bg-paper">
                      <span className={`absolute inset-y-0 left-0 rounded-md transition-colors duration-300 ${ok ? "bg-leaf" : "bg-sunk"}`} style={{ width: `${Math.min(100, (r.lo / top) * 100)}%` }} />
                      <span className="absolute inset-y-0 left-2 flex items-center text-sm font-semibold">{show(r.lo)}{r.hi > r.lo * 1.03 ? "+" : ""}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {!all && <button type="button" className="btn btn-quiet mt-4 sm:hidden" onClick={() => setAll(true)}>Show all {rows.length} countries</button>}
          <p className="mt-5 max-w-[70ch] text-sm text-muted">
            Each figure is a published living-cost estimate or the money a visa asks you to show, turned into a monthly amount at a recent exchange rate. Tuition is extra. Countries without a confirmed figure are left out. Each country page has the details and source.
          </p>
        </div>
      </div>
    </section>
  );
}
