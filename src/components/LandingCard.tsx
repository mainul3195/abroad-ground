"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { awardIn, mayLand, ONWARD, restUntil } from "@/lib/landing";
import { NAME, SITE, SUPPORT_URL } from "@/lib/seo";

const OPENED = "abroad-ground-opened";
const REST = "abroad-ground-landing";

const opened = (): string[] => JSON.parse(sessionStorage.getItem(OPENED) ?? "[]");
function quiet(until: string) {
  try {
    if (localStorage.getItem(REST) !== "never") localStorage.setItem(REST, until);
  } catch {
    // Storage is blocked. The card does not appear in that case either.
  }
}

const Plane = () => (
  <svg viewBox="0 0 320 64" aria-hidden className="landing-sky block w-full">
    <path d="M-198 54h720" stroke="#fff" strokeWidth="3" strokeDasharray="18 14" opacity="0.75" />
    <g className="landing-plane"><path fill="#fff" d="M4 25c0-3 3-4 7-4h13L14 4h7l18 17h16c7 0 12 3 12 6s-5 5-12 5H40L27 47h-7l6-15H14l-6 6H3l3-10z" /></g>
  </svg>
);

/** A small card in the corner once someone has opened a few awards and is back at a list. It never covers the page. */
export function LandingCard() {
  const path = usePathname();
  const [card, setCard] = useState<{ path: string; count: number; onward: string } | null>(null);
  const [clapped, setClapped] = useState(false);
  const [shared, setShared] = useState("");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    try {
      const id = awardIn(path);
      if (id) sessionStorage.setItem(OPENED, JSON.stringify([...new Set([...opened(), id])]));
      if (path.startsWith("/thank-you")) quiet("never");
      const count = opened().length;
      if (!mayLand(path, count, localStorage.getItem(REST), Date.now())) return;
      const land = () => {
        // Someone who is typing a search is busy. Wait for them.
        if (document.activeElement?.matches("input, select, textarea")) {
          timer = setTimeout(land, 3000);
          return;
        }
        quiet(restUntil(Date.now()));
        setClapped(false);
        setShared("");
        setCard({ path, count, onward: ONWARD[Math.floor(Math.random() * ONWARD.length)] });
      };
      timer = setTimeout(land, 1800);
    } catch {
      // Without storage we could not remember that the card was closed, so it stays away.
    }
    return () => clearTimeout(timer);
  }, [path]);

  // Any support link on the site counts, not only the one on this card.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest?.(`a[href="${SUPPORT_URL}"]`)) quiet("never");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  async function share() {
    const url = `${SITE}/`;
    try {
      if (navigator.share) await navigator.share({ title: NAME, text: "Scholarships by nationality, study costs and professors, with sources.", url });
      else {
        await navigator.clipboard.writeText(url);
        setShared("Link copied. Send it to a friend.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setShared("Send them this address: abroadground.com");
    }
  }

  const close = () => setCard(null);
  return (
    <div aria-live="polite" className="print:hidden">
      {card?.path === path && (
        <aside aria-label="A note from Abroad Ground" className="landing-card" onKeyDown={(e) => e.key === "Escape" && close()}>
          <Plane />
          <button type="button" aria-label="Close" className="absolute right-1.5 top-1.5 grid size-11 place-items-center rounded-full text-white hover:bg-white/20" onClick={close}>
            <svg viewBox="0 0 16 16" aria-hidden className="size-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M3 3l10 10M13 3L3 13" /></svg>
          </button>
          <div className="px-4 pb-1.5 pt-3 sm:px-5 sm:pb-3 sm:pt-4">
            {clapped ? (
              <>
                <p className="flex items-center gap-3 text-xl font-bold"><span aria-hidden className="landing-clap text-3xl">👏</span>The crew takes a bow!</p>
                <p className="mt-1.5">Know someone who dreams of studying abroad? Bring them on board.</p>
                <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="btn btn-main" onClick={share}>Share with a friend</button></div>
                {shared && <p className="mt-2 text-sm">{shared}</p>}
              </>
            ) : (
              <>
                <p className="text-xl font-bold">Smooth landing?</p>
                <p className="mt-1">{card.count} scholarships checked. Take a breath, you are doing great.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a className="btn btn-main !px-3.5 text-[0.9375rem]" href={SUPPORT_URL} target="_blank" rel="noreferrer" onClick={close}>Leave a landing tip</a>
                  <button type="button" className="btn btn-quiet !px-3.5 text-[0.9375rem]" onClick={() => setClapped(true)}>Clap for the crew</button>
                </div>
              </>
            )}
            <button type="button" className="link mt-1 min-h-11 font-semibold" onClick={close}>{card.onward}</button>
          </div>
        </aside>
      )}
    </div>
  );
}
