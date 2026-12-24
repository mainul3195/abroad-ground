"use client";
import Link from "next/link";
import { useMemo } from "react";
import { countByHost } from "@/lib/match";
import { flag, PLACES, placeName } from "@/lib/places";
import type { Opportunity } from "@/lib/schema";
import { usePrefs } from "@/lib/store";
import { PlacePicker } from "../PlacePicker";

export function findHref(from: string | null, to: string[]) {
  const q = new URLSearchParams();
  if (from) q.set("from", from);
  if (to.length) q.set("to", to.join(","));
  return q.size ? `/find?${q}` : "/find";
}

/** The first question on the homepage: where are you from, and where do you want to go? */
export function StartSearch() {
  const { prefs: { passport, targets }, update } = usePrefs();
  return (
    <>
      <p className="mt-4 max-w-[42ch] text-lg text-muted">Tell us your nationality and we show the funding you could apply for.</p>
      <div className="mt-5 grid max-w-[27rem] gap-3">
        <PlacePicker label="Your nationality" placeholder="Type a country" value={passport ? [passport] : []} onChange={([code]) => update({ passport: code ?? null })} />
        <PlacePicker multiple max={8} label="Where you want to go" placeholder="Anywhere, or add countries" value={targets} onChange={(codes) => update({ targets: codes })} />
        <Link href={findHref(passport, targets)} className="btn btn-main mt-1 justify-self-start text-lg">Show my opportunities</Link>
      </div>
    </>
  );
}

/** Phones and small tablets start here, with a picture of the case. Wide screens start inside the 3D story. */
export function PhoneIntro() {
  return (
    <section className="wrap grid items-center gap-x-10 pb-6 pt-6 sm:grid-cols-[1.3fr_1fr] lg:hidden">
      <div>
        <h1 className="text-[clamp(2.1rem,9.4vw,3.4rem)]">Find where you can study, and who will pay for it</h1>
        <StartSearch />
      </div>
      <picture>
        {/* An empty picture for wide screens, which show the 3D case instead. */}
        <source media="(min-width: 64rem)" srcSet="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" />
        <img src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/suitcase.webp`} alt="" width={480} height={496} fetchPriority="high" className="mx-auto mt-6 h-auto w-[min(15rem,62vw)] sm:w-full sm:max-w-[20rem]" />
      </picture>
    </section>
  );
}

export function TopCountries({ opportunities }: { opportunities: Opportunity[] }) {
  const { prefs: { passport } } = usePrefs();
  const top = useMemo(() => {
    const counts = countByHost(opportunities, passport, placeName);
    return PLACES.filter((p) => counts[p.code]).map((p) => ({ ...p, count: counts[p.code] })).sort((a, b) => b.count - a.count).slice(0, 10);
  }, [opportunities, passport]);
  return (
    <section className="bg-surface py-14 lg:hidden">
      <div className="wrap">
        <h2 className="display">Most funding{passport ? ` for ${placeName(passport)}` : ""}</h2>
        <ul className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {top.map((p) => (
            <li key={p.code}>
              <Link href={`/country/${p.slug}`} className="flex min-h-13 items-center gap-2.5 rounded-xl bg-paper px-3 py-2 font-semibold leading-tight">
                <span aria-hidden className="text-xl">{flag(p.code)}</span><span className="min-w-0 flex-1">{p.name}</span><span className="font-normal text-muted">{p.count}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-5"><Link className="link" href="/scholarships">Browse scholarship lists</Link></p>
      </div>
    </section>
  );
}
