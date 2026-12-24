"use client";
import Link from "next/link";
import { useMemo } from "react";
import { countByHost, isPast, matchPassport } from "@/lib/match";
import { flag, PLACES, placeName } from "@/lib/places";
import { CONTINENTS } from "@/lib/regions";
import type { Opportunity } from "@/lib/schema";
import { usePrefs, useToday } from "@/lib/store";
import { DeadlineText, Hosts } from "./OpportunityCard";

export function HomeLists({ opportunities, withFacts }: { opportunities: Opportunity[]; withFacts: string[] }) {
  const { prefs: { passport } } = usePrefs();
  const today = useToday();
  const counts = useMemo(() => countByHost(opportunities, passport, placeName), [opportunities, passport]);
  const next = useMemo(
    () =>
      opportunities
        .filter((o) => o.status === "active" && o.deadline.date && (!today || !isPast(o, today)))
        .filter((o) => !passport || matchPassport(o, passport, placeName(passport)).verdict !== "no")
        .sort((a, b) => a.deadline.date!.localeCompare(b.deadline.date!))
        .slice(0, 6),
    [opportunities, passport, today],
  );

  return (
    <>
      <section className="bg-surface py-14">
        <div className="wrap">
          <h2 className="text-3xl">Closing next{passport ? ` for citizens of ${placeName(passport)}` : ""}</h2>
          {next.length ? (
            <ol className="mt-6 grid gap-x-12 md:grid-cols-2">
              {next.map((o) => (
                <li key={o.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t-[1.5px] border-line py-3.5">
                  <span className="min-w-0">
                    <Link href={`/opportunity/${o.id}`} className="font-semibold underline-offset-4 hover:underline">{o.name}</Link>
                    <span className="block text-sm text-muted"><Hosts o={o} /></span>
                  </span>
                  <span className="text-sm"><DeadlineText o={o} /></span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4">No dated deadlines ahead. Many schemes open on dates set by each embassy, so <Link className="link" href="/find">see everything open to you</Link>.</p>
          )}
        </div>
      </section>

      <section className="wrap py-14">
        <h2 className="text-3xl">Every country</h2>
        <p className="mt-2 max-w-[62ch] text-muted">
          The number shows opportunities{passport ? " you could apply for or should check" : " recorded so far"}. Countries in bold also have cost and visa facts.
        </p>
        <div className="mt-6 divide-y-[1.5px] divide-line border-y-[1.5px] border-line">
          {Object.keys(CONTINENTS).map((continent) => {
            const places = PLACES.filter((p) => p.continent === continent);
            const total = places.filter((p) => counts[p.code]).length;
            return (
              <details key={continent} className="group" open={continent === "Asia" || continent === "Europe"}>
                <summary className="flex min-h-14 list-none items-center justify-between gap-4 text-xl font-semibold [&::-webkit-details-marker]:hidden">
                  <span>{continent} <span className="text-base font-normal text-muted">{total} of {places.length} with opportunities</span></span>
                  <svg aria-hidden width="16" height="10" viewBox="0 0 16 10" className="transition-transform group-open:rotate-180"><path d="M1.5 1.5 8 8l6.5-6.5" fill="none" stroke="currentColor" strokeWidth="2.5" /></svg>
                </summary>
                <ul className="grid gap-x-6 pb-6 sm:grid-cols-2 lg:grid-cols-4">
                  {places.map((p) => (
                    <li key={p.code}>
                      <Link
                        href={`/country/${p.slug}`}
                        prefetch={false}
                        className={`flex min-h-10 items-center gap-2 rounded-md px-2 hover:bg-sunk ${withFacts.includes(p.code) ? "font-semibold" : counts[p.code] ? "" : "text-muted"}`}
                      >
                        <span aria-hidden>{flag(p.code)}</span>
                        <span className="min-w-0 flex-1">{p.name}</span>
                        {counts[p.code] && <span>{counts[p.code]}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </section>
    </>
  );
}
