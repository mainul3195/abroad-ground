"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { daysBetween, formatDate } from "@/lib/format";
import { isPast, matchPassport } from "@/lib/match";
import { placeName } from "@/lib/places";
import type { Opportunity } from "@/lib/schema";
import { useMedia, usePrefs, useToday } from "@/lib/store";
import { useWebGL } from "@/lib/webgl";
import guide from "../../../knowledge/guide/preparation.json";
import { Boundary } from "../Boundary";
import { PlacePicker } from "../PlacePicker";
import { FIRST_ITEM, LAST, LAST_ITEM } from "./case-poses";

const CaseScene = dynamic(() => import("./CaseScene"), { ssr: false });

export function findHref(from: string | null, to: string[]) {
  const q = new URLSearchParams();
  if (from) q.set("from", from);
  if (to.length) q.set("to", to.join(","));
  return q.size ? `/find?${q}` : "/find";
}

const PAPERS = guide.documents.map((d) => d.split(",")[0]);
/** Shorter headings for the 3D sheets, so every one can be read. */
const HEADINGS = PAPERS.map((p) => p.replace(" or research proposal", "").replace("Language and admission test", "Test").replace(" in academic style", ""));
const PAPER_STOP = 4;
const ITEMS = ["Passport", "Degree", "Documents", "Money", "Deadline"];

export function Story({ opportunities, universities, countries }: { opportunities: Opportunity[]; universities: number; countries: number }) {
  const { prefs, update } = usePrefs();
  const { passport, targets } = prefs;
  const today = useToday();
  const still = useMedia("(prefers-reduced-motion: reduce)", false);
  const webgl = useWebGL();
  const section = useRef<HTMLElement>(null);
  const at = useRef(0);
  const wake = useRef<(() => void) | null>(null);
  const [stop, setStop] = useState(0);
  const [paper, setPaper] = useState(0);
  const [chosePaper, setChosePaper] = useState(false);
  const pickPaper = (k: number) => { setPaper(k); setChosePaper(true); };

  // The stack opens at each document in turn until the visitor picks one.
  useEffect(() => {
    if (stop !== PAPER_STOP || still || chosePaper) return;
    const timer = setInterval(() => setPaper((k) => (k + 1) % PAPERS.length), 1900);
    return () => clearInterval(timer);
  }, [stop, still, chosePaper]);

  useEffect(() => {
    const read = () => {
      const box = section.current?.getBoundingClientRect();
      if (!box) return;
      const room = box.height - window.innerHeight;
      at.current = room > 0 ? Math.min(1, Math.max(0, -box.top / room)) * LAST : 0;
      setStop(Math.round(at.current));
      if (box.bottom > 0) wake.current?.();
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);

  const go = (to: number) => {
    const el = section.current;
    if (!el) return;
    const room = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.offsetTop + (room * to) / LAST, behavior: still ? "auto" : "smooth" });
  };

  const open = useMemo(() => {
    if (!passport) return null;
    const verdicts = opportunities.map((o) => matchPassport(o, passport, placeName(passport)).verdict);
    return { yes: verdicts.filter((v) => v === "yes").length, check: verdicts.filter((v) => v === "check").length };
  }, [opportunities, passport]);
  const next = useMemo(
    () =>
      opportunities
        .filter((o) => o.status === "active" && o.deadline.status === "confirmed" && o.deadline.date && (!today || !isPast(o, today)))
        .filter((o) => !passport || matchPassport(o, passport, placeName(passport)).verdict !== "no")
        .filter((o) => !targets.length || o.hosts === "ANY" || o.hosts.some((h) => targets.includes(h)))
        .sort((a, b) => a.deadline.date!.localeCompare(b.deadline.date!))[0],
    [opportunities, passport, targets, today],
  );
  const funding = (["full", "partial", "tuition"] as const).map((kind) => ({
    kind,
    count: opportunities.filter((o) => o.funding === kind).length,
    label: { full: "Full funding", partial: "Part of the cost", tuition: "Tuition only" }[kind],
    tint: { full: "bg-leaf", partial: "bg-butter", tuition: "bg-apricot" }[kind],
  }));
  const names = useMemo(() => targets.map(placeName), [targets]);
  const ticket = useMemo(
    () => ({
      from: passport ? placeName(passport) : "Home",
      to: targets.length ? placeName(targets[targets.length - 1]) : "Abroad",
      fromCode: passport,
      toCode: targets.at(-1) ?? null,
      name: next?.name ?? "Your scholarship",
      closes: next?.deadline.date ? formatDate(next.deadline.date) : "Check the date",
      days: next?.deadline.date && today ? daysBetween(today, next.deadline.date) : null,
    }),
    [passport, targets, next, today],
  );

  const panels: { key: string; className: string; body: ReactNode }[] = [
    {
      key: "intro",
      className: "panel-side",
      body: (
        <>
          <h1 className="text-[clamp(2.1rem,min(4.9vw,8.2svh),4.4rem)]">Find where you can study, and who will pay for it</h1>
          <p className="mt-4 max-w-[42ch] text-lg text-muted">Tell us your nationality and we show the funding you could apply for.</p>
          <div className="mt-5 grid max-w-[27rem] gap-3">
            <PlacePicker label="Your nationality" placeholder="Type a country" value={passport ? [passport] : []} onChange={([code]) => update({ passport: code ?? null })} />
            <PlacePicker multiple max={8} label="Where you want to go" placeholder="Anywhere, or add countries" value={targets} onChange={(codes) => update({ targets: codes })} />
            <Link href={findHref(passport, targets)} className="btn btn-main mt-1 justify-self-start text-lg">Show my opportunities</Link>
          </div>
        </>
      ),
    },
    {
      key: "empty",
      className: "panel-top",
      body: (
        <>
          <h2>Start with an empty case</h2>
          <p className="mx-auto mt-3 max-w-[46ch] text-lg text-muted">Five things go in before you can study abroad. Scroll to pack them one by one.</p>
        </>
      ),
    },
    {
      key: "passport",
      className: "panel-side",
      body: (
        <>
          <h2>Your passport sets what is open to you</h2>
          {open && passport ? (
            <p className="mt-4 text-lg text-muted">
              <strong className="text-ink">{open.yes} confirmed open</strong> to citizens of {placeName(passport)}, and {open.check} more to check with the provider.
            </p>
          ) : (
            <p className="mt-4 text-lg text-muted">Many scholarships list the countries they accept. Choose yours to see the count change.</p>
          )}
          <div className="mt-5 max-w-[24rem]"><PlacePicker label="Your nationality" placeholder="Type a country" value={passport ? [passport] : []} onChange={([code]) => update({ passport: code ?? null })} /></div>
        </>
      ),
    },
    {
      key: "degree",
      className: "panel-side",
      body: (
        <>
          <h2>Judge a university on more than its rank</h2>
          <dl className="mt-4 grid gap-x-4 gap-y-3 max-lg:grid-cols-2 lg:mt-5">
            {guide.sarc.map((s, i) => (
              <div key={s.letter} className="flex gap-2.5 lg:gap-3.5">
                <span aria-hidden className={`mt-0.5 size-4 shrink-0 rounded-full ${["bg-leaf", "bg-butter", "bg-lilac", "bg-rose"][i]}`} />
                <div><dt className="font-semibold">{s.name}</dt><dd className="text-muted max-lg:text-sm">{s.ask}</dd></div>
              </div>
            ))}
          </dl>
          <p className="mt-5"><Link className="link" href="/compare">Compare countries side by side</Link></p>
          <p className="mt-2 text-sm text-muted max-lg:hidden">{universities} universities in {countries} countries are listed here.</p>
        </>
      ),
    },
    {
      key: "documents",
      className: "panel-side",
      body: (
        <>
          <h2>{guide.documents.length} documents to gather early</h2>
          <ul className="mt-4 grid max-sm:sr-only grid-cols-2 gap-x-2 gap-y-0.5 max-lg:text-sm max-lg:leading-snug lg:mt-5 lg:grid-cols-1">
            {PAPERS.map((title, k) => (
              <li key={title}>
                <button type="button" aria-pressed={paper === k} onClick={() => pickPaper(k)} className="paper-pick">{title}</button>
              </li>
            ))}
          </ul>
          <p className="mt-5"><Link className="link" href="/prepare">Tick them off as you go</Link></p>
        </>
      ),
    },
    {
      key: "money",
      className: "panel-side",
      body: (
        <>
          <h2>Someone else may pay</h2>
          <p className="mt-4 text-lg text-muted">Of {opportunities.length} opportunities recorded here, this many cover:</p>
          <ul className="mt-5 grid gap-2.5">
            {funding.map((f) => (
              <li key={f.kind}>
                <Link href={`/find?funding=${f.kind}`} className="group grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3 font-medium">
                  <span className="group-hover:underline">{f.label}</span>
                  <span className="h-7 overflow-hidden rounded-md bg-sunk"><span className={`block h-full rounded-md ${f.tint}`} style={{ width: `${(f.count / opportunities.length) * 100}%` }} /></span>
                  <span className="text-lg font-bold">{f.count}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">For the other {opportunities.length - funding.reduce((n, f) => n + f.count, 0)}, the amount depends on the host or course.</p>
        </>
      ),
    },
    {
      key: "deadline",
      className: "panel-side",
      body: (
        <>
          <h2>The deadline comes before everything</h2>
          {next?.deadline.date ? (
            <>
              <p className="mt-4 text-lg text-muted">{passport || targets.length ? "The next confirmed one that may suit you:" : "The next confirmed one:"}</p>
              <p className="mt-3 text-xl font-semibold"><Link className="underline-offset-4 hover:underline" href={`/opportunity/${next.id}`}>{next.name}</Link></p>
              <p className="mt-1 text-lg">{formatDate(next.deadline.date)}{today && <span className="font-semibold text-pin">, {daysBetween(today, next.deadline.date)} days left</span>}</p>
            </>
          ) : (
            <p className="mt-4 text-lg text-muted">No confirmed date matches your choices yet. Embassies often publish theirs separately.</p>
          )}
          <p className="mt-5"><Link className="link" href="/saved">Save deadlines and add them to your calendar</Link></p>
        </>
      ),
    },
    {
      key: "packed",
      className: "panel-top",
      body: (
        <>
          <h2>Packed and ready</h2>
          <p className="mx-auto mt-3 max-w-[46ch] text-lg text-muted">Everything you need is inside. Time to go.</p>
        </>
      ),
    },
    {
      key: "flight",
      className: "panel-top",
      body: (
        <>
          <h2>Your flight is here</h2>
          <p className="mx-auto mt-3 max-w-[46ch] text-lg text-muted">
            {names.length ? `Next stop: ${new Intl.ListFormat("en", { type: "disjunction" }).format(names)}.` : "Choose where you want to go, and it goes on your case."}
          </p>
        </>
      ),
    },
    {
      key: "away",
      className: "panel-top",
      body: (
        <>
          <h2>You are on your way</h2>
          <p className="mt-5"><Link href={findHref(passport, targets)} className="btn btn-main text-lg">Show my opportunities</Link></p>
        </>
      ),
    },
  ];

  if (!webgl) {
    return <section className="wrap grid gap-16 py-10">{panels.filter((p) => !["empty", "packed", "flight", "away"].includes(p.key)).map((p) => <div key={p.key} className="panel-plain">{p.body}</div>)}</section>;
  }
  return (
    <section ref={section} aria-label="What you need to study abroad" className="relative -mt-14" style={{ height: `${(LAST + 1) * 105}svh` }}>
      <div className="story-stage sticky top-0 h-svh overflow-clip" data-stop={panels[stop].key}>
        <div className="absolute inset-0">
          <Boundary fallback={null}>
            <CaseScene atRef={at} wakeRef={wake} still={still} traveller={passport ? placeName(passport) : null} places={names} ticket={ticket} papers={HEADINGS} paper={paper} onPaper={pickPaper} onPick={go} />
          </Boundary>
        </div>
        <div className="wrap pointer-events-none relative h-full">
          {panels.map((p, i) => (
            <div key={p.key} className={`panel ${p.className}`} data-on={i === stop} data-past={i < stop} inert={i !== stop}>{p.body}</div>
          ))}
        </div>
        <nav aria-label="What goes in the case" className="case-nav" data-on={stop > 0 && stop <= LAST_ITEM} inert={stop === 0 || stop > LAST_ITEM}>
          {ITEMS.map((label, i) => (
            <button key={label} type="button" aria-current={stop === i + FIRST_ITEM ? "step" : undefined} data-done={stop > i + FIRST_ITEM} onClick={() => go(i + FIRST_ITEM)}>
              {stop > i + FIRST_ITEM && <svg aria-hidden className="max-sm:hidden" width="12" height="10" viewBox="0 0 12 10"><path d="m1.5 5.2 3 3 6-6.7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              {label}{stop > i + FIRST_ITEM && <span className="sr-only">, packed</span>}
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
