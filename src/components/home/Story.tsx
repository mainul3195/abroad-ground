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
import { FIRST_ITEM, LAST, LAST_ITEM, STOPS } from "./case-poses";
import { findHref, StartSearch } from "./Intro";

const CaseScene = dynamic(() => import("./CaseScene"), { ssr: false });

const PAPERS = guide.documents.map((d) => d.split(",")[0]);
/** Shorter headings for the 3D sheets, so every one can be read. */
const HEADINGS = PAPERS.map((p) => p.replace(" or research proposal", "").replace("Language and admission test", "Test").replace(" in academic style", ""));
/** Phones see the first stop as a page of its own, so their story starts at the empty case. */
const firstStop = () => (matchMedia("(min-width: 64rem)").matches ? 0 : 1);
const PAPER_STOP = STOPS.indexOf("documents");
const ITEMS = ["Passport", "Degree", "Professor", "Documents", "Money", "Deadline"];

export function Story({ opportunities, universities, countries }: { opportunities: Opportunity[]; universities: number; countries: number }) {
  const { prefs, update } = usePrefs();
  const { passport, targets } = prefs;
  const today = useToday();
  const still = useMedia("(prefers-reduced-motion: reduce)", false);
  const webgl = useWebGL();
  const section = useRef<HTMLElement>(null);
  const steps = useRef<HTMLElement>(null);
  const at = useRef(0);
  const wake = useRef<(() => void) | null>(null);
  const [stop, setStop] = useState(0);
  const [near, setNear] = useState(false);
  const [paper, setPaper] = useState(0);
  const [chosePaper, setChosePaper] = useState(false);
  const [topic, setTopic] = useState("");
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
      const first = firstStop();
      at.current = room > 0 ? first + Math.min(1, Math.max(0, -box.top / room)) * (LAST - first) : first;
      setStop(Math.round(at.current));
      if (box.bottom > 0) wake.current?.();
      // The 3D scene is heavy. On phones it is further down, so it loads when someone gets close.
      if (box.top < window.innerHeight * 2.5) setNear(true);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);

  // On narrow phones the row of steps is wider than the screen, so it follows the current one.
  useEffect(() => {
    const row = steps.current;
    const now = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && now) row.scrollTo({ left: now.offsetLeft - (row.clientWidth - now.offsetWidth) / 2, behavior: still ? "auto" : "smooth" });
  }, [stop, still]);

  const go = (to: number) => {
    const el = section.current;
    if (!el) return;
    const room = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.offsetTop + (room * (to - firstStop())) / (LAST - firstStop()), behavior: still ? "auto" : "smooth" });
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
      className: "panel-side max-lg:hidden",
      body: (
        <>
          <p role="heading" aria-level={1} className="text-[clamp(2.1rem,min(4.9vw,8.2svh),4.4rem)] font-[720] leading-[1.08] tracking-[-0.02em] [font-stretch:118%] [text-wrap:balance]">Find where you can study, and who will pay for it</p>
          <StartSearch />
        </>
      ),
    },
    {
      key: "empty",
      className: "panel-top",
      body: (
        <>
          <h2>Start with an empty case</h2>
          <p className="mx-auto mt-3 max-w-[46ch] text-lg text-muted">Six things go in before you can study abroad. Scroll to pack them one by one.</p>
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
      key: "professor",
      className: "panel-side",
      body: (
        <>
          <h2>Find the professor who works on your idea</h2>
          <p className="mt-4 text-lg text-muted">For a PhD or a research master&apos;s, this person can decide the outcome. Search by topic and see who published on it lately.</p>
          <form action={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/professors/`} className="mt-5 grid max-w-[26rem] gap-3">
            <label className="font-semibold">Your research interest
              <input name="q" className="field mt-1.5 font-normal" maxLength={120} autoComplete="off" placeholder="Example: solar cells" value={topic} onChange={(e) => setTopic(e.target.value)} />
            </label>
            <button type="submit" className="btn btn-main justify-self-start">Find professors</button>
          </form>
          <p className="mt-4 max-lg:hidden"><Link className="link" href="/guides/email-a-professor">What to write in the first email</Link></p>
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
          <p className="mt-5"><Link className="link" href="/tracker">Track your applications in one place</Link></p>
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
    return <section className="wrap grid gap-16 py-10">{panels.filter((p) => !["empty", "packed", "flight", "away"].includes(p.key)).map((p) => <div key={p.key} className={`panel-plain ${p.key === "intro" ? "max-lg:hidden" : ""}`}>{p.body}</div>)}</section>;
  }
  return (
    <section ref={section} aria-label="What you need to study abroad" className="story-track relative lg:-mt-14" style={{ "--stops": LAST } as React.CSSProperties}>
      <div className="story-stage sticky top-0 h-svh overflow-clip" data-stop={panels[stop].key}>
        <div className="absolute inset-0">
          <Boundary fallback={null}>
            {near && <CaseScene atRef={at} wakeRef={wake} still={still} traveller={passport ? placeName(passport) : null} places={names} ticket={ticket} topic={topic.trim() || "your topic"} papers={HEADINGS} paper={paper} onPaper={pickPaper} onPick={go} />}
          </Boundary>
        </div>
        <div className="wrap pointer-events-none relative h-full">
          {panels.map((p, i) => (
            <div key={p.key} className={`panel ${p.className}`} data-on={i === stop} data-past={i < stop} inert={i !== stop}>{p.body}</div>
          ))}
        </div>
        <nav ref={steps} aria-label="What goes in the case" className="case-nav" data-on={stop > 0 && stop <= LAST_ITEM} inert={stop === 0 || stop > LAST_ITEM}>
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
