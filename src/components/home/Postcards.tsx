"use client";
import Link from "next/link";
import { useRef } from "react";
import { flag, placeByCode, placeName } from "@/lib/places";
import type { Comment } from "@/lib/schema";
import { TINTS } from "../map-types";

export function Postcards({ comments }: { comments: Comment[] }) {
  const rail = useRef<HTMLUListElement>(null);
  const move = (way: number) => rail.current?.scrollBy({ left: way * Math.min(rail.current.clientWidth * 0.8, 860), behavior: "smooth" });
  return (
    <section className="overflow-clip py-14 sm:py-28">
      <div className="wrap flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 className="display">Postcards from students</h2>
          <p className="mt-3 max-w-[56ch] text-lg text-muted">What students said, summarised in our words. Each card links to the original.</p>
        </div>
        <div className="flex gap-2">
          {[-1, 1].map((way) => (
            <button key={way} type="button" onClick={() => move(way)} aria-label={way < 0 ? "Earlier postcards" : "More postcards"} className="btn btn-quiet size-12 !p-0">
              <svg aria-hidden width="10" height="16" viewBox="0 0 10 16" className={way < 0 ? "rotate-180" : ""}><path d="m1.5 1.5 6.5 6.5-6.5 6.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          ))}
        </div>
      </div>
      <ul ref={rail} className="rail mt-10" tabIndex={0} aria-label="Student postcards">
        {comments.map((c, i) => (
          <li key={c.id} className="postcard">
            <div className="flex min-w-0 flex-col">
              <p className="text-[1.05rem] leading-relaxed">{c.summary}</p>
              <p className="mt-auto pt-4 font-semibold">{c.speaker}</p>
              <p className="text-sm"><a className="link" href={c.source.url} target="_blank" rel="noreferrer">Read the original</a>{c.context === "official-testimonial" && <span className="text-muted">, published by the provider</span>}</p>
            </div>
            <Link href={`/country/${placeByCode(c.country)?.slug}`} className="stamp" style={{ backgroundColor: TINTS[i % TINTS.length] }}>
              <span aria-hidden className="text-4xl">{flag(c.country)}</span>
              <span className="text-sm font-bold leading-tight">{placeName(c.country)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
