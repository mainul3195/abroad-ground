"use client";
import Link from "next/link";
import type { Opportunity } from "@/lib/schema";
import { changeApplications, STAGES, usePrefs, useToday, type Stage } from "@/lib/store";
import { newApplication, type Status } from "@/lib/tracker";
import { DeadlineText, Hosts, SaveButton } from "./OpportunityCard";

const AS: Record<Stage, Status> = { Interested: "Shortlisted", Preparing: "Preparing", Applied: "Submitted", "Result received": "Submitted" };

/** Awards the visitor saved and does not track yet. */
export function SavedList({ opportunities }: { opportunities: Opportunity[] }) {
  const { prefs, update } = usePrefs();
  const items = opportunities.filter((o) => prefs.saved[o.id] && !prefs.applications.some((a) => a.page === `/opportunity/${o.id}/`)).sort((a, b) => (a.deadline.date ?? "9999").localeCompare(b.deadline.date ?? "9999"));
  const change = (id: string, part: Partial<{ stage: Stage; note: string }>) => update({ saved: { ...prefs.saved, [id]: { ...prefs.saved[id], ...part } } });

  const today = useToday();
  // Only a published date is copied. A guess would look like a fact in the tracker.
  const track = (o: Opportunity) => changeApplications((apps) => [...apps, newApplication({ name: o.name, page: `/opportunity/${o.id}/`, portal: o.url, deadline: o.deadline.status === "confirmed" && o.deadline.date && (!today || o.deadline.date >= today) ? o.deadline.date : "", status: AS[prefs.saved[o.id].stage], note: prefs.saved[o.id].note })]);

  if (!items.length) return null;
  return (
    <section className="mt-16">
      <h2 className="text-2xl">Saved scholarships</h2>
      <p className="mt-2 max-w-[60ch] text-muted">Press Track when you decide to apply. You can then follow its documents and professors too.</p>
      <ul className="mt-6">
        {items.map((o) => (
          <li key={o.id} className="grid gap-4 border-t-[1.5px] border-line py-5 md:grid-cols-[1fr_12rem_16rem_auto] md:items-start">
            <div>
              <h3 className="text-lg"><Link className="underline-offset-4 hover:underline" href={`/opportunity/${o.id}`}>{o.name}</Link></h3>
              <p className="text-sm text-muted"><Hosts o={o} /></p>
              <p className="mt-1 text-sm"><DeadlineText o={o} /></p>
            </div>
            <label className="text-sm font-medium">Stage
              <select className="field mt-1" value={prefs.saved[o.id].stage} onChange={(e) => change(o.id, { stage: e.target.value as Stage })}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
            </label>
            <label className="text-sm font-medium">Your note
              <input className="field mt-1" value={prefs.saved[o.id].note} placeholder="Documents, contacts, next step" onChange={(e) => change(o.id, { note: e.target.value })} />
            </label>
            <div className="flex gap-2 md:pt-6"><button type="button" className="btn btn-main !min-h-10 !px-4 text-sm" onClick={() => track(o)}>Track<span className="sr-only">: {o.name}</span></button><SaveButton id={o.id} name={o.name} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
