"use client";
import Link from "next/link";
import { isHostedBy, matchPassport } from "@/lib/match";
import { placeName } from "@/lib/places";
import type { Opportunity } from "@/lib/schema";
import { usePrefs } from "@/lib/store";
import { MatchNote, OpportunityCard } from "./OpportunityCard";
import { PlacePicker } from "./PlacePicker";

const order = { yes: 0, check: 1, no: 2 };

export function CountryOpportunities({ code, all }: { code: string; all: Opportunity[] }) {
  const { prefs: { passport }, update } = usePrefs();
  const rows = all
    .filter((o) => o.status === "active" && isHostedBy(o, code))
    .map((o) => ({ o, match: passport ? matchPassport(o, passport, placeName(passport)) : null }))
    .sort((a, b) => (a.match ? order[a.match.verdict] : 0) - (b.match ? order[b.match.verdict] : 0));
  const usable = rows.filter((r) => r.match?.verdict !== "no");
  const closed = rows.filter((r) => r.match?.verdict === "no");
  const groups = [
    { title: "Government", rows: usable.filter(({ o }) => o.hosts !== "ANY" && o.type === "government") },
    { title: "Universities", rows: usable.filter(({ o }) => o.hosts !== "ANY" && o.type === "university") },
    { title: "Foundations and international bodies", rows: usable.filter(({ o }) => o.hosts !== "ANY" && o.type !== "government" && o.type !== "university") },
    { title: "Programmes covering several countries", rows: usable.filter(({ o }) => o.hosts === "ANY") },
  ].filter((g) => g.rows.length);
  const local = usable.some(({ o }) => o.hosts !== "ANY");

  return (
    <div>
      <div className="mb-8 max-w-sm">
        <PlacePicker label="Your nationality" placeholder="Type a country" value={passport ? [passport] : []} onChange={([c]) => update({ passport: c ?? null })} />
      </div>
      {!local && (
        <p className="mb-8 max-w-[62ch] rounded-lg bg-sunk px-4 py-3">
          We have not recorded funding specific to {placeName(code)}{passport ? " that you could apply for" : ""}. That does not mean none exists. Ask its embassy and your target university.
        </p>
      )}
      {groups.map((g) => (
        <section key={g.title} className="mb-8">
          <h3 className="mb-3 text-xl">{g.title}</h3>
          {g.rows.map(({ o, match }) => <OpportunityCard key={o.id} o={o} match={match} />)}
        </section>
      ))}
      {closed.length > 0 && (
        <details className="border-t-[1.5px] border-line pt-3">
          <summary className="min-h-10 font-semibold">{closed.length} not open to your nationality</summary>
          <ul className="grid gap-3 py-2">
            {closed.map(({ o, match }) => (
              <li key={o.id}><Link className="link font-medium" href={`/opportunity/${o.id}`}>{o.name}</Link>{match && <MatchNote match={match} />}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
