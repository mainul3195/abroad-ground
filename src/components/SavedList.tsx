"use client";
import Link from "next/link";
import { toCalendar } from "@/lib/ics";
import { isPast } from "@/lib/match";
import type { Opportunity } from "@/lib/schema";
import { STAGES, usePrefs, useToday, type Stage } from "@/lib/store";
import { DeadlineText, Hosts, SaveButton } from "./OpportunityCard";

export function SavedList({ opportunities }: { opportunities: Opportunity[] }) {
  const { prefs, update } = usePrefs();
  const today = useToday();
  const items = opportunities.filter((o) => prefs.saved[o.id]).sort((a, b) => (a.deadline.date ?? "9999").localeCompare(b.deadline.date ?? "9999"));
  const dated = items.filter((o) => o.deadline.date && (!today || !isPast(o, today)));
  const change = (id: string, part: Partial<{ stage: Stage; note: string }>) => update({ saved: { ...prefs.saved, [id]: { ...prefs.saved[id], ...part } } });

  function download() {
    const url = URL.createObjectURL(new Blob([toCalendar(dated)], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "study-abroad-deadlines.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (!items.length) {
    return (
      <div className="mt-8">
        <p className="max-w-[55ch] text-lg">Save opportunities as you look around. They appear here with their deadlines, and you can track each application.</p>
        <Link href="/find" className="btn btn-main mt-5">Find opportunities</Link>
      </div>
    );
  }
  return (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-[60ch] text-muted">Kept in this browser only. Clearing your browser data removes the list.</p>
        {dated.length > 0 && <button type="button" className="btn btn-main" onClick={download}>Add {dated.length} {dated.length === 1 ? "deadline" : "deadlines"} to calendar</button>}
      </div>
      <ul className="mt-6">
        {items.map((o) => (
          <li key={o.id} className="grid gap-4 border-t-[1.5px] border-line py-5 md:grid-cols-[1fr_12rem_16rem_auto] md:items-start">
            <div>
              <h2 className="text-lg"><Link className="underline-offset-4 hover:underline" href={`/opportunity/${o.id}`}>{o.name}</Link></h2>
              <p className="text-sm text-muted"><Hosts o={o} /></p>
              <p className="mt-1 text-sm"><DeadlineText o={o} /></p>
            </div>
            <label className="text-sm font-medium">Stage
              <select className="field mt-1" value={prefs.saved[o.id].stage} onChange={(e) => change(o.id, { stage: e.target.value as Stage })}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
            </label>
            <label className="text-sm font-medium">Your note
              <input className="field mt-1" value={prefs.saved[o.id].note} placeholder="Documents, contacts, next step" onChange={(e) => change(o.id, { note: e.target.value })} />
            </label>
            <div className="md:pt-6"><SaveButton id={o.id} name={o.name} /></div>
          </li>
        ))}
      </ul>
    </>
  );
}
