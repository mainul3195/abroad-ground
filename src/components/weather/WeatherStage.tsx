"use client";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { MONTHS, monthLook, type Now, nowLook, SEASON, sceneName, seasons, signature, weatherName } from "@/lib/climate";
import type { Climate, Sight } from "@/lib/schema";
import type { Scene } from "./engine";
import { inkFor, type Land, type Look, skyCss, skyFor } from "./look";

type Live = { state: "idle" | "loading" | "failed" } | { state: "ready"; now: Now; at: number; zone: string };
const deg = (t: number) => `${Math.round(t) || 0}°`.replace("-", "−");
const hash = (text: string) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

/** Asked for only when the visitor presses "Right now". It sends the city's position, never the visitor's. */
async function askNow(c: Climate) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${c.lat.toFixed(2)}&longitude=${c.lon.toFixed(2)}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`;
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error(String(response.status));
  const { current, timezone } = await response.json();
  const now: Now = { temperature: current.temperature_2m, code: current.weather_code, wind: current.wind_speed_10m };
  if (![now.temperature, now.code, now.wind].every(Number.isFinite)) throw new Error("incomplete");
  return { now, zone: String(timezone) };
}

/** A living landscape behind the whole page. The heading stands in it and the rest of the page slides over it. */
export function WeatherStage({ city, climate, land, sight, heading, children }: { city: string; climate: Climate; land: Land; sight?: Sight; heading: ReactNode; children: ReactNode }) {
  const typical = signature(climate, sight), year = seasons(climate);
  const [month, setMonth] = useState(typical.month);
  const [showNow, setShowNow] = useState(false);
  const [live, setLive] = useState<Live>({ state: "idle" });
  const [paused, setPaused] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [still, setStill] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null), scene = useRef<Scene | null>(null);

  const isLive = showNow && live.state === "ready";
  const look: Look = isLive ? nowLook(climate, land, new Date(live.at), live.now, sight) : monthLook(climate, land, month, sight);
  const latest = useRef(look);
  useEffect(() => { latest.current = look; });

  useEffect(() => {
    const node = canvas.current!, motion = matchMedia("(prefers-reduced-motion: reduce)");
    let gone = false, off = () => {};
    const start = async () => {
      const { createScene } = await import("./engine");
      if (gone) return;
      const made = createScene(node, latest.current, hash(city), { still: motion.matches, small: innerWidth < 700, onReady: () => setDrawn(true) });
      if (!made) return;
      scene.current = made;
      setStill(motion.matches);
      made.run();
      const seen = () => (document.hidden || node.dataset.paused === "true" ? made.pause() : made.run());
      const move = (e: PointerEvent) => e.pointerType === "mouse" && made.pointer(e.clientX, e.clientY);
      const size = new ResizeObserver(() => made.resize());
      size.observe(node);
      document.addEventListener("visibilitychange", seen);
      addEventListener("pointermove", move, { passive: true });
      off = () => { size.disconnect(); document.removeEventListener("visibilitychange", seen); removeEventListener("pointermove", move); made.destroy(); scene.current = null; };
    };
    // The words come first. The picture starts once the page has settled.
    const wait = window.setTimeout(() => void start().catch(() => {}), 60);
    return () => { gone = true; clearTimeout(wait); off(); };
  }, [city]);

  const key = JSON.stringify(look);
  useEffect(() => { scene.current?.show(JSON.parse(key) as Look); }, [key]);
  useEffect(() => { if (paused) scene.current?.pause(); else if (!document.hidden) scene.current?.run(); }, [paused]);

  const pick = (m: number) => { setShowNow(false); setMonth(m); };
  const now = async () => {
    setShowNow(true);
    if (live.state === "loading" || (live.state === "ready" && Date.now() - live.at < 6e5)) return;
    setLive({ state: "loading" });
    try { setLive({ state: "ready", at: Date.now(), ...(await askNow(climate)) }); } catch { setLive({ state: "failed" }); setShowNow(false); }
  };

  const sky = skyFor(look), ink = inkFor(sky);
  const low = Math.min(...climate.lo), span = Math.max(...climate.hi) - low || 1;
  const wet = Math.round(climate.wet[month]), snow = Math.round(climate.snow[month]);
  const clock = isLive ? new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", weekday: "long", timeZone: live.zone }).format(live.at) : "";

  return (
    <div className="weather" data-ink={ink}>
      <div className="weather-sky print:hidden" style={{ background: skyCss(sky) }} aria-hidden>
        <canvas ref={canvas} data-drawn={drawn} data-paused={paused} />
      </div>
      <div className="weather-hero">
        <div className="wrap flex flex-1 flex-col pt-5">
          <div className="weather-words">{heading}</div>
          <section aria-label={`Weather in ${city}`} className="weather-panel mt-auto">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div aria-live="polite" className="min-h-[4.6rem] min-w-0 flex-1 basis-72">
                <p className="text-xl font-bold leading-tight [font-stretch:112%]">{isLive ? `${weatherName(live.now.code, look.sun < 0)}, ${deg(live.now.temperature)}C` : `${sceneName(look)}, ${MONTHS[month]}`}</p>
                <p className="mt-1">
                  {isLive
                    ? `${city} right now. It is ${clock} there.`
                    : `Usually ${deg(climate.lo[month])} to ${deg(climate.hi[month])}C, with ${snow ? `snow on ${snow} ${snow === 1 ? "day" : "days"}` : `${wet} rainy ${wet === 1 ? "day" : "days"}`}.`}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  {live.state === "failed" && !showNow ? "The live weather did not load. Check your connection, then press “Right now” again."
                    : isLive ? <>Weather data by <a className="link" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a>, shown as our own drawing.</>
                    : month === typical.month ? typical.why : `${SEASON[year[month]].name}: ${SEASON[year[month]].means}.`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="segments" role="group" aria-label="Which weather to show">
                  <button type="button" aria-pressed={!showNow && month === typical.month} onClick={() => pick(typical.month)}>Typical scene</button>
                  <button type="button" aria-pressed={showNow} onClick={now}>{live.state === "loading" ? "Loading…" : "Right now"}</button>
                </div>
                {drawn && !still && (
                  <button type="button" className="weather-pause" aria-label={paused ? "Play the moving background" : "Pause the moving background"} onClick={() => setPaused(!paused)}>
                    <svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden>{paused ? <path d="M6 3.5v13l11-6.5z" /> : <path d="M5 3.5h3.5v13H5zM11.5 3.5H15v13h-3.5z" />}</svg>
                  </button>
                )}
              </div>
            </div>
            <div className="weather-year" role="group" aria-label="See the scene for each month">
              {MONTHS.map((name, i) => (
                <button key={name} type="button" aria-pressed={!showNow && i === month} aria-label={`${name}: ${SEASON[year[i]].name}, ${deg(climate.lo[i])} to ${deg(climate.hi[i])}C`} onClick={() => pick(i)}>
                  <span className="weather-high">{deg(climate.hi[i])}</span>
                  <span className="weather-bar" style={{ "--from": (climate.lo[i] - low) / span, "--to": (climate.hi[i] - low) / span, "--season": SEASON[year[i]].color } as CSSProperties}><i /></span>
                  <span className="max-sm:hidden">{name.slice(0, 3)}</span><span className="sm:hidden">{name[0]}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
      <div className="weather-sheet">{children}</div>
    </div>
  );
}
