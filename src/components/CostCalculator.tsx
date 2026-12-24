"use client";
import { useId, useState } from "react";
import { convert } from "@/lib/format";
import type { Country, Money } from "@/lib/schema";
import { usePrefs } from "@/lib/store";
import { useRates } from "./RatesProvider";

const YEARLY = { month: 12, semester: 2, year: 1, programme: 1, once: 1 };
const middle = (m?: Money) => (m ? Math.round((m.min + (m.max ?? m.min)) / 2) * YEARLY[m.per] : 0);

/** Estimates what is left to pay. Starts from recorded figures; every number can be changed. */
export function CostCalculator({ facts, name }: { facts: Country; name: string }) {
  const id = useId();
  const { rates, date } = useRates();
  const { prefs } = usePrefs();
  const firstTuition = facts.tuition[0]?.amount;
  const currency = firstTuition?.currency ?? facts.living?.currency ?? facts.proofOfFunds?.currency ?? "USD";
  const local = (m?: Money) => (m ? Math.round(convert(middle(m), m.currency, currency, rates) ?? 0) : 0);
  const [v, setV] = useState({ tuition: local(firstTuition), living: local(facts.living ?? facts.proofOfFunds), oneOff: local(facts.visaFee), years: 1, award: 0 });

  const cost = (v.tuition + v.living) * v.years + v.oneOff;
  const left = Math.max(0, cost - v.award * v.years);
  const show = (n: number, to: string) => {
    const amount = convert(n, currency, to, rates);
    return amount === null ? null : `${to} ${Math.round(amount).toLocaleString("en")}`;
  };
  const input = (key: keyof typeof v, label: string, hint?: string) => (
    <div>
      <label htmlFor={`${id}-${key}`} className="block font-semibold">{label}</label>
      <input
        id={`${id}-${key}`}
        type="number"
        inputMode="decimal"
        min={key === "years" ? 1 : 0}
        max={key === "years" ? 8 : undefined}
        className="field mt-1"
        value={v[key]}
        onChange={(e) => setV({ ...v, [key]: Math.max(0, Number(e.target.value) || 0) })}
      />
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );

  return (
    <div className="rounded-xl bg-sunk p-5">
      <h3 className="text-xl">What would {name} cost you?</h3>
      <p className="mt-1 text-sm text-muted">Amounts in {currency}. Starting figures come from the facts on this page; type your own to replace them.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {input("tuition", "Tuition a year", facts.tuition[0]?.label ?? "No figure recorded")}
        {input("living", "Living costs a year", facts.living ? undefined : facts.proofOfFunds ? "Based on the funds you must show" : "No figure recorded")}
        {input("years", "Years of study")}
        {input("oneOff", "Visa and one-off costs", facts.visaFee ? undefined : "No visa fee recorded")}
        {input("award", "Funding you expect a year")}
      </div>
      <output className="mt-5 block border-t-[1.5px] border-line pt-4" htmlFor={id}>
        <span className="block text-muted">Left for you to pay</span>
        <strong className="block text-3xl font-bold [font-stretch:112%]">{currency} {Math.round(left).toLocaleString("en")}</strong>
        {prefs.currency !== currency && <span>about {show(left, prefs.currency)}</span>}
        <span className="mt-1 block text-sm text-muted">Exchange rates from {date.slice(5, 16)}. Travel and health insurance are extra unless you add them.</span>
      </output>
    </div>
  );
}
