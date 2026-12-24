"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { daysBetween, LEVEL_LABEL } from "@/lib/format";
import { isPast, matchPassport } from "@/lib/match";
import { placeName } from "@/lib/places";
import type { Level, Opportunity } from "@/lib/schema";
import { usePrefs, useToday } from "@/lib/store";
import { Hosts, SaveButton } from "../OpportunityCard";

const TABS: (Level | "all")[] = ["all", "bachelor", "master", "phd"];
const shortDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" }).slice(0, 6);

/** Station-board tiles. A tile turns over only when its own letter changes. */
function Flaps({ text, row }: { text: string; row: number }) {
  return (
    <span className="flaps" aria-hidden>
      {[...text].map((char, i) => <span key={`${i}${char}`} className="flap" style={{ animationDelay: `${row * 45 + i * 30}ms` }}>{char === " " ? "\u00a0" : char}</span>)}
    </span>
  );
}

export function Departures({ opportunities, rows: most = 7 }: { opportunities: Opportunity[]; rows?: number }) {
  const { prefs: { passport } } = usePrefs();
  const today = useToday();
  const [level, setLevel] = useState<Level | "all">("all");
  const [seen, setSeen] = useState(false);
  const board = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { threshold: 0.2 });
    if (board.current) watcher.observe(board.current);
    return () => watcher.disconnect();
  }, []);

  const rows = useMemo(
    () =>
      opportunities
        .filter((o) => o.status === "active" && o.deadline.date && (!today || !isPast(o, today)))
        .filter((o) => level === "all" || o.levels.includes(level))
        .filter((o) => !passport || matchPassport(o, passport, placeName(passport)).verdict !== "no")
        .sort((a, b) => a.deadline.date!.localeCompare(b.deadline.date!))
        .slice(0, most),
    [opportunities, passport, level, today, most],
  );

  return (
    <section className="py-14 sm:py-28">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="display max-w-[16ch]">Closing next{passport ? ` for ${placeName(passport)}` : ""}</h2>
          <div role="group" aria-label="Level of study" className="segments">
            {TABS.map((t) => <button key={t} type="button" aria-pressed={level === t} onClick={() => setLevel(t)}>{t === "all" ? "All levels" : LEVEL_LABEL[t]}</button>)}
          </div>
        </div>
        <ol ref={board} className={`mt-8 overflow-hidden rounded-[1.25rem] bg-surface ${seen ? "board-on" : ""}`}>
          {rows.map((o, i) => {
            const days = today ? daysBetween(today, o.deadline.date!) : null;
            return (
              <li key={i} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2.5 border-b border-line px-4 py-4 last:border-0 sm:px-6 md:gap-x-5 md:grid-cols-[auto_1fr_11rem_auto]">
                <Flaps text={shortDate(o.deadline.date!)} row={i} />
                <div className="min-w-0 max-md:order-last max-md:col-span-3">
                  <Link href={`/opportunity/${o.id}`} className="text-lg font-semibold leading-snug underline-offset-4 hover:underline">{o.name}</Link>
                  <p className="text-sm text-muted"><Hosts o={o} />{o.deadline.status !== "confirmed" && ". Date not confirmed"}</p>
                </div>
                <p>
                  {days !== null && (
                    <>
                      <span className={`font-semibold ${days <= 30 ? "text-pin" : ""}`}>{days === 0 ? "Closes today" : days === 1 ? "1 day left" : `${days} days left`}</span>
                      <span aria-hidden className="mt-1 block h-1.5 rounded-full bg-sunk max-md:hidden"><span className={`block h-full rounded-full ${days <= 30 ? "bg-pin" : "bg-accent"}`} style={{ width: `${Math.max(4, 100 - days / 1.2)}%` }} /></span>
                    </>
                  )}
                </p>
                <div><SaveButton id={o.id} name={o.name} /></div>
              </li>
            );
          })}
          {!rows.length && <li className="px-6 py-8">No dated deadlines ahead at this level. Many schemes open on dates set by each embassy.</li>}
        </ol>
        <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2"><Link className="link" href="/deadlines">See deadlines month by month</Link><Link className="link" href="/find">See every opportunity, with or without a date</Link></p>
      </div>
    </section>
  );
}
