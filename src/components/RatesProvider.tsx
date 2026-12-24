"use client";
import { createContext, useContext, type ReactNode } from "react";
import { formatConverted, formatMoney } from "@/lib/format";
import type { Money } from "@/lib/schema";
import { usePrefs } from "@/lib/store";

type Rates = { date: string; source: string; rates: Record<string, number> };
const RatesContext = createContext<Rates>({ date: "", source: "", rates: {} });
export const useRates = () => useContext(RatesContext);

export function RatesProvider({ value, children }: { value: Rates; children: ReactNode }) {
  return <RatesContext.Provider value={value}>{children}</RatesContext.Provider>;
}

export function MoneyText({ money }: { money: Money }) {
  const { rates } = useRates();
  const { prefs } = usePrefs();
  const converted = formatConverted(money, prefs.currency, rates);
  return (
    <>
      <span className="font-semibold">{formatMoney(money)}</span>
      {converted && <span className="text-muted"> ({converted})</span>}
      {money.note && <span className="block text-sm text-muted">{money.note}</span>}
    </>
  );
}

export function CurrencySelect({ className = "" }: { className?: string }) {
  const { rates } = useRates();
  const { prefs, update } = usePrefs();
  return (
    <label className={`inline-flex items-center gap-2 text-sm font-medium ${className}`}>
      Convert to
      <select className="field !w-auto !min-h-10 !py-1" value={prefs.currency} onChange={(e) => update({ currency: e.target.value })}>
        {Object.keys(rates).sort().map((c) => <option key={c}>{c}</option>)}
      </select>
    </label>
  );
}
