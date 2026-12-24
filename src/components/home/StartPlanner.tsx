"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { useToday } from "@/lib/store";

const STEPS = [
  { before: 14, title: "Shortlist", text: "Compare countries, courses and funding", href: "/compare" },
  { before: 12, title: "Tests", text: "Book language and admission tests", href: "/prepare" },
  { before: 11, title: "People", text: "Ask referees, write to professors", href: "/prepare" },
  { before: 9, title: "Apply", text: "Send scholarship and university applications", href: "/find" },
  { before: 4, title: "Visa", text: "Show funds, book the appointment", href: "/compare" },
  { before: 1, title: "Fly", text: "Housing, insurance, tickets", href: "/prepare" },
];
const shift = (iso: string, months: number) => {
  const [y, m] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + months, 1));
};
const label = (d: Date, month: "short" | "long" = "short") => d.toLocaleDateString("en-GB", { month, year: "numeric", timeZone: "UTC" });
/** The first September at least ten months away, the most common start. */
const defaultAhead = (iso: string) => {
  const month = Number(iso.slice(5, 7));
  const toSeptember = (9 - month + 12) % 12;
  return toSeptember < 8 ? toSeptember + 12 : toSeptember;
};

export function StartPlanner() {
  const id = useId();
  const today = useToday();
  const [chosen, setChosen] = useState<number | null>(null);
  const ahead = chosen ?? (today ? defaultAhead(today) : 14);
  const late = STEPS.filter((s) => s.before > ahead).length;

  return (
    <section className="bg-surface py-14 sm:py-28">
      <div className="wrap">
        <div className="mx-auto max-w-[46rem] text-center">
          <h2 className="display">When do you want to start?</h2>
          <p className="mt-4 text-lg text-muted">Drag to your first month abroad. The plan moves with it.</p>
        </div>
        <div className="mx-auto mt-10 max-w-[64rem]">
          <label htmlFor={id} className="block text-center text-[clamp(1.6rem,4vw,2.6rem)] font-bold leading-none [font-stretch:112%]">{today ? label(shift(today, ahead), "long") : "Your start month"}</label>
          <input id={id} type="range" min={2} max={26} value={ahead} aria-valuetext={today ? label(shift(today, ahead), "long") : undefined} onChange={(e) => setChosen(Number(e.target.value))} className="slider mx-auto mt-6 max-w-[36rem]" style={{ "--at": `${((ahead - 2) / 24) * 100}%` } as React.CSSProperties} />
          <ol className="plan mt-12">
            {STEPS.map((s) => {
              const past = s.before > ahead;
              const now = s.before === ahead;
              return (
                <li key={s.title} data-state={past ? "past" : now ? "now" : "ahead"}>
                  <span aria-hidden className="plan-dot" />
                  <div>
                    <p className="font-semibold text-muted">{today ? (past ? "Do this now" : now ? "This month" : label(shift(today, ahead - s.before))) : `${s.before} months before`}</p>
                    <h3 className="mt-1 text-xl"><Link href={s.href} className="underline-offset-4 hover:underline">{s.title}</Link></h3>
                    <p className="mt-1 text-muted">{s.text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
          <p aria-live="polite" className="mt-8 min-h-14 text-center">
            {late === 0 ? "You have time for every step." : late < 4 ? `${late} ${late === 1 ? "step is" : "steps are"} already due. It can still work, so start with ${late === 1 ? "that" : "those"}.` : "That is very soon. Most funded places for this start have probably closed, so consider a later month."}
            <span className="block text-sm text-muted">A typical plan, not a rule. Each university and scholarship sets its own dates.</span>
          </p>
        </div>
      </div>
    </section>
  );
}
