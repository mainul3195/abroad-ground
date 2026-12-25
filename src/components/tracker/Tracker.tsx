"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { saveCalendar, saveFile } from "@/lib/ics";
import { isPast } from "@/lib/match";
import type { Opportunity } from "@/lib/schema";
import { backup, changeApplications, restore, usePrefs, useToday } from "@/lib/store";
import { inOrder, MOST, newApplication, nextSteps, OPEN, type Application } from "@/lib/tracker";
import { SavedList } from "../SavedList";
import { ApplicationPass } from "./ApplicationPass";

type Uni = { name: string; page: string };
const FEW = 5;

const EXAMPLE: Application = {
  id: "example", name: "University of Oulu", programme: "PhD in Energy Engineering", page: "", portal: "", deadline: "", status: "Preparing", note: "",
  docs: [{ name: "Statement of purpose", state: "In progress" }, { name: "CV", state: "Ready" }, { name: "Recommendation letters", state: "To do" }, { name: "Transcripts", state: "Sent" }, { name: "Language test", state: "Ready" }],
  professors: [{ name: "Your professor", email: "", state: "Replied", date: "", note: "" }],
};

export function Tracker({ opportunities, universities }: { opportunities: Opportunity[]; universities: Uni[] }) {
  const { prefs } = usePrefs();
  const today = useToday();
  const apps = prefs.applications;
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [gone, setGone] = useState<Application | null>(null);
  const [said, setSaid] = useState("");
  const picker = useRef<HTMLInputElement>(null);

  const steps = today ? nextSteps(apps, today) : [];
  const tracked = new Set(apps.map((a) => a.page));
  const own = apps.filter((a) => a.deadline && OPEN.includes(a.status) && (!today || a.deadline >= today));
  const saved = opportunities.filter((o) => prefs.saved[o.id] && !tracked.has(`/opportunity/${o.id}/`));
  const dated = saved.filter((o) => o.deadline.date && (!today || !isPast(o, today)));
  const dates = own.length + dated.length;
  const something = apps.length > 0 || saved.length > 0;

  function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name")).trim();
    if (!name) return;
    const made = newApplication({ name, programme: String(form.get("programme")).trim(), deadline: String(form.get("deadline")), page: universities.find((u) => u.name.toLowerCase() === name.toLowerCase())?.page ?? "" });
    changeApplications((list) => [...list, made]);
    setGone(null);
    setSaid("");
    setAdding(false);
    setOpenId(made.id);
  }

  async function load(file: File | undefined) {
    if (!file) return;
    const count = file.size > 5_000_000 ? null : restore(await file.text());
    setGone(null);
    setSaid(count === null ? "That file is not a tracker backup. Choose the file you saved from this page." : `Backup added: ${count} ${count === 1 ? "item" : "items"}.`);
  }

  return (
    <>
      <div className="mt-6 flex flex-wrap gap-2">
        {apps.length < MOST && <button type="button" className="btn btn-main" aria-expanded={adding} onClick={() => setAdding(!adding)}>Add an application</button>}
        {dates > 0 && (
          <button type="button" className="btn btn-quiet" onClick={() => saveCalendar(dated, "study-abroad-deadlines.ics", own.map((a) => ({ id: a.id, date: a.deadline, title: `${a.name} deadline`, text: [a.programme, a.portal].filter(Boolean).join("\n") })))}>
            Add {dates} {dates === 1 ? "deadline" : "deadlines"} to calendar
          </button>
        )}
        {something && <button type="button" className="btn btn-quiet" onClick={() => saveFile(backup(), "application/json", `abroad-ground-tracker-${today}.json`)}>Save a backup file</button>}
        <button type="button" className="btn btn-quiet" onClick={() => picker.current?.click()}>Open a backup file</button>
        <input ref={picker} type="file" accept="application/json,.json" className="hidden" aria-label="Backup file" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      <p className="mt-3 max-w-[65ch] text-sm text-muted">Kept in this browser only. We cannot see it. Clearing browser data removes it, so save a backup file now and then, and open that file to move to another device.</p>

      {adding && (
        <form onSubmit={add} className="pop mt-5 grid items-end gap-4 rounded-xl bg-sunk p-5 sm:p-6 md:grid-cols-[1.4fr_1.2fr_11rem_auto]">
          <label className="block font-semibold">University or scholarship
            <input autoFocus required name="name" list="known-universities" maxLength={200} autoComplete="off" className="field mt-1.5 font-normal" placeholder="Type any name" />
          </label>
          <datalist id="known-universities">{universities.map((u) => <option key={u.name} value={u.name} />)}</datalist>
          <label className="block font-semibold">Programme <input name="programme" maxLength={200} autoComplete="off" className="field mt-1.5 font-normal" placeholder="MSc Computer Science" /></label>
          <label className="block font-semibold">Deadline <input name="deadline" type="date" className="field mt-1.5 font-normal" /></label>
          <button type="submit" className="btn btn-main">Add</button>
        </form>
      )}

      <p role="status" className="mt-4 empty:hidden">
        {gone ? <>Removed {gone.name}. <button type="button" className="link font-semibold" onClick={() => { changeApplications((list) => [...list, gone]); setGone(null); }}>Undo</button></> : said}
      </p>

      {steps.length > 0 && (
        <section className="mt-8">
          <h2 className="text-2xl">Do next</h2>
          <ul className="mt-3 max-w-[62rem]">
            {steps.slice(0, all ? undefined : FEW).map((s) => (
              <li key={s.id} className="border-t-[1.5px] border-line">
                <button type="button" className="flex min-h-12 w-full items-center gap-3 py-2 text-left hover:underline hover:underline-offset-4" onClick={() => { setOpenId(s.app); requestAnimationFrame(() => document.getElementById(`app-${s.app}`)?.scrollIntoView({ block: "start" })); }}>
                  <span aria-hidden className={`size-3 shrink-0 rounded-full ${s.urgent ? "bg-pin" : "bg-butter"}`} />
                  <span className={s.urgent ? "font-semibold" : ""}>{s.text}</span>
                </button>
              </li>
            ))}
          </ul>
          {steps.length > FEW && <button type="button" className="btn btn-quiet mt-2 text-sm" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show ${steps.length - FEW} more`}</button>}
        </section>
      )}

      {apps.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-2xl">Your applications</h2>
          <ul className="mt-4 grid gap-4">
            {inOrder(apps).map((a) => (
              <li key={a.id} id={`app-${a.id}`} className="scroll-mt-20">
                <ApplicationPass
                  app={a} today={today} open={openId === a.id}
                  onToggle={() => setOpenId(openId === a.id ? null : a.id)}
                  onChange={(part) => changeApplications((list) => list.map((x) => (x.id === a.id ? { ...x, ...part } : x)))}
                  onRemove={() => { changeApplications((list) => list.filter((x) => x.id !== a.id)); setSaid(""); setGone(a); }}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="mt-10">
          <h2 className="text-2xl">Nothing tracked yet</h2>
          <p className="mt-2 max-w-[62ch]">Add a university above, or press &quot;Track my application&quot; on any <Link className="link" href="/rankings">university page</Link>. Each one gets a pass like this:</p>
          <div className="mt-4" inert aria-label="Example application"><ApplicationPass app={EXAMPLE} today={null} open={false} onToggle={() => {}} onChange={() => {}} onRemove={() => {}} /></div>
        </section>
      )}
      <SavedList opportunities={opportunities} />
    </>
  );
}
