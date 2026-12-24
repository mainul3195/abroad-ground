"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Component, useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { countByHost } from "@/lib/match";
import { flag, placeByCode, placeName } from "@/lib/places";
import type { Opportunity } from "@/lib/schema";
import { useMedia, usePrefs } from "@/lib/store";
import { FlatMap } from "./FlatMap";
import type { MapFile } from "./map-types";
import { PlacePicker } from "./PlacePicker";

const Placeholder = () => (
  <div aria-hidden className="grid h-full place-items-center"><div className="aspect-square h-[72%] rounded-full bg-sea opacity-70" /></div>
);
const Globe = dynamic(() => import("./Globe"), { ssr: false, loading: Placeholder });

/** Shows the drawn map if the 3D scene fails, for example when the graphics driver refuses it. */
class MapBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError = () => ({ broken: true });
  render() {
    return this.state.broken ? this.props.fallback : this.props.children;
  }
}

const never = () => () => {};
let webgl: boolean | null = null;
function hasWebGL() {
  if (webgl === null) {
    const context = document.createElement("canvas").getContext("webgl2");
    webgl = !!context;
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return webgl;
}

export function findHref(from: string | null, to: string[]) {
  const q = new URLSearchParams();
  if (from) q.set("from", from);
  if (to.length) q.set("to", to.join(","));
  return q.size ? `/find?${q}` : "/find";
}

export function Explorer({ opportunities }: { opportunities: Opportunity[] }) {
  const router = useRouter();
  const { prefs, update } = usePrefs();
  const [map, setMap] = useState<MapFile | null>(null);
  const [failed, setFailed] = useState(false);
  const [flat, setFlat] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const can3d = useSyncExternalStore(never, hasWebGL, () => true);
  const still = useMedia("(prefers-reduced-motion: reduce)", false);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/map/countries.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setMap)
      .catch(() => setFailed(true));
  }, []);

  const { passport, targets } = prefs;
  const focus = targets.at(-1) ?? passport;
  const counts = useMemo(() => countByHost(opportunities, passport, placeName), [opportunities, passport]);
  const open = useCallback(
    (code: string) => {
      const place = placeByCode(code);
      if (place) router.push(`/country/${place.slug}`);
    },
    [router],
  );
  const showFlat = flat || !can3d;
  const mapProps = map && { map, counts, from: passport, targets, hovered, onHover: setHovered, onPick: open };

  return (
    <section className="wrap grid items-center gap-x-10 gap-y-6 pb-10 lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[minmax(21rem,5fr)_8fr]">
      <div className="relative z-20 pt-4 lg:pt-0">
        <h1 className="text-[clamp(2.1rem,4.6vw,3.7rem)]">Find where you can study, and who will pay for it</h1>
        <p className="mt-4 max-w-[46ch] text-lg text-muted">
          Tell us your nationality. The globe then shows only the countries with funding you could apply for.
        </p>
        <div className="mt-6 grid gap-4">
          <PlacePicker
            label="Your nationality"
            placeholder="Type a country"
            value={passport ? [passport] : []}
            onChange={([code]) => update({ passport: code ?? null })}
          />
          <PlacePicker
            multiple
            max={8}
            label="Where you want to go"
            hint="Pick one or more, or leave empty to see everywhere."
            placeholder="Add a country"
            value={targets}
            onChange={(codes) => update({ targets: codes })}
          />
          <Link href={findHref(passport, targets)} className="btn btn-main justify-self-start text-lg">Show my opportunities</Link>
        </div>
      </div>

      <div className="relative">
        <div className="aspect-square w-full lg:h-[min(46rem,82dvh)] lg:aspect-auto">
          {failed ? (
            <p className="grid h-full place-items-center text-center">The map did not load. Use the country list below instead.</p>
          ) : !mapProps ? (
            <Placeholder />
          ) : showFlat ? (
            <FlatMap {...mapProps} />
          ) : (
            <MapBoundary fallback={<FlatMap {...mapProps} />}><Globe {...mapProps} focus={focus} still={still} /></MapBoundary>
          )}
        </div>
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="font-medium">
            {hovered ? (
              <>
                <span aria-hidden>{flag(hovered)}</span> {placeName(hovered)}
                <span className="font-normal text-muted">
                  {counts[hovered]
                    ? `, ${counts[hovered]} ${counts[hovered] === 1 ? "opportunity" : "opportunities"}${passport ? " to look at" : ""}`
                    : ", nothing recorded yet"}
                </span>
              </>
            ) : (
              <span className="font-normal text-muted">Coloured, raised countries have opportunities. Select one to open it.</span>
            )}
          </p>
          {can3d && (
            <button type="button" className="btn btn-quiet text-sm" onClick={() => setFlat(!flat)}>{flat ? "Show globe" : "Show flat map"}</button>
          )}
        </div>
      </div>
    </section>
  );
}
