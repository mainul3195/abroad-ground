"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { countByHost } from "@/lib/match";
import { flag, placeByCode, placeName, PLACES } from "@/lib/places";
import type { Opportunity } from "@/lib/schema";
import { useMedia, usePrefs } from "@/lib/store";
import { useWebGL } from "@/lib/webgl";
import { Boundary } from "./Boundary";
import { FlatMap } from "./FlatMap";
import type { MapFile } from "./map-types";

const Placeholder = () => (
  <div aria-hidden className="grid h-full place-items-center"><div className="aspect-square h-[72%] rounded-full bg-sea opacity-70" /></div>
);
const Globe = dynamic(() => import("./Globe"), { ssr: false, loading: Placeholder });

/** A country near the middle of each part of the world, for turning the globe there. */
const VIEWS = { Europe: "DE", Asia: "CN", Africa: "CD", "North America": "US", "South America": "BR", Oceania: "AU" } as const;
type View = keyof typeof VIEWS;

export function Explorer({ opportunities }: { opportunities: Opportunity[] }) {
  const router = useRouter();
  const { prefs: { passport, targets } } = usePrefs();
  const [map, setMap] = useState<MapFile | null>(null);
  const [failed, setFailed] = useState(false);
  const [flat, setFlat] = useState(false);
  const [near, setNear] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [view, setView] = useState<View | null>(null);
  const box = useRef<HTMLElement>(null);
  const can3d = useWebGL();
  const still = useMedia("(prefers-reduced-motion: reduce)", false);

  // The globe is heavy, so it loads only when the visitor is about to reach it.
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      watcher.disconnect();
    }, { rootMargin: "120% 0px" });
    if (box.current) watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return;
    fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/map/countries.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setMap)
      .catch(() => setFailed(true));
  }, [near]);

  const focus = view ? VIEWS[view] : (targets.at(-1) ?? passport);
  const counts = useMemo(() => countByHost(opportunities, passport, placeName), [opportunities, passport]);
  const leaders = useMemo(
    () => PLACES.filter((p) => counts[p.code] && (!view || p.continent === view)).sort((a, b) => counts[b.code] - counts[a.code]).slice(0, 7),
    [counts, view],
  );
  const open = useCallback(
    (code: string) => {
      const place = placeByCode(code);
      if (place) router.push(`/country/${place.slug}`);
    },
    [router],
  );
  const mapProps = map && { map, counts, from: passport, targets, hovered, onHover: setHovered, onPick: open };

  return (
    <section ref={box} id="globe" className="overflow-clip py-20 sm:py-28">
      <div className="wrap">
        <div className="mx-auto max-w-[46rem] text-center">
          <h2 className="display">Turn the world. Pick a place</h2>
          <p className="mt-4 text-lg text-muted">
            {passport ? `Coloured countries have funding that citizens of ${placeName(passport)} could apply for or should check.` : "Coloured countries have funding recorded here. Select one to open it."}
          </p>
        </div>
        <div role="group" aria-label="Turn the globe to" className="segments mx-auto mt-7">
          {(Object.keys(VIEWS) as View[]).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(view === v ? null : v)}>{v}</button>)}
        </div>
        <div className="mt-2 grid items-center gap-x-10 gap-y-6 lg:grid-cols-[1fr_17rem]">
          <div className="aspect-square w-full lg:aspect-auto lg:h-[min(46rem,82svh)]">
            {failed ? (
              <p className="grid h-full place-items-center text-center">The map did not load. Use the country list below instead.</p>
            ) : !mapProps ? (
              <Placeholder />
            ) : flat || !can3d ? (
              <FlatMap {...mapProps} />
            ) : (
              <Boundary fallback={<FlatMap {...mapProps} />}><Globe {...mapProps} focus={focus} still={still} /></Boundary>
            )}
          </div>
          <div>
            <h3 className="text-xl">{view ? `Most funding in ${view}` : "Most funding"}</h3>
            <ul className="mt-3">
              {leaders.map((p) => (
                <li key={p.code}>
                  <Link
                    href={`/country/${p.slug}`}
                    onPointerEnter={() => setHovered(p.code)}
                    onPointerLeave={() => setHovered(null)}
                    className={`flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium ${hovered === p.code ? "bg-surface" : ""}`}
                  >
                    <span aria-hidden>{flag(p.code)}</span><span className="flex-1">{p.name}</span><span className="text-muted">{counts[p.code]}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p aria-live="polite" className="mt-3 min-h-14 px-3">
              {hovered && !leaders.some((p) => p.code === hovered) && (
                <><strong><span aria-hidden>{flag(hovered)}</span> {placeName(hovered)}</strong><span className="block text-muted">{counts[hovered] ? `${counts[hovered]} ${counts[hovered] === 1 ? "opportunity" : "opportunities"}` : "Nothing recorded yet"}</span></>
              )}
            </p>
            {can3d && <button type="button" className="btn btn-quiet text-sm" onClick={() => setFlat(!flat)}>{flat ? "Show globe" : "Show flat map"}</button>}
          </div>
        </div>
      </div>
    </section>
  );
}
