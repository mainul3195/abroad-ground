"use client";
import Link from "next/link";
import { daysBetween, formatDate } from "@/lib/format";
import { emailSearch } from "@/lib/professors";
import { DOC_STATES, finished, OPEN, PROF_STATES, STATUSES, webAddress, type Application, type Contact, type Doc, type Status } from "@/lib/tracker";

const TINT: Record<Status, string> = { Shortlisted: "bg-sunk", Preparing: "bg-butter", Submitted: "bg-lilac", Interview: "bg-apricot", Offer: "bg-leaf", "Not accepted": "bg-rose", Withdrawn: "bg-sunk" };
const PAPER: Record<Doc["state"], string> = { "To do": "bg-sunk", "In progress": "bg-butter", Ready: "bg-leaf", Sent: "bg-leaf" };
/** States that mean something was sent or said, so the day matters. */
const DATED: Contact["state"][] = ["Emailed", "Replied", "Meeting planned"];

type Props = { app: Application; today: string | null; open: boolean; onToggle: () => void; onChange: (part: Partial<Application>) => void; onRemove: () => void };

/** One application drawn as a boarding pass. The stub counts the days; opening it shows documents, professors and notes. */
export function ApplicationPass({ app: a, today, open, onToggle, onChange, onRemove }: Props) {
  const ready = a.docs.filter(finished).length;
  const left = a.deadline && today ? daysBetween(today, a.deadline) : null;
  const waiting = OPEN.includes(a.status);
  const setDoc = (i: number, part: Partial<Doc>) => onChange({ docs: a.docs.map((d, k) => (k === i ? { ...d, ...part } : d)) });
  const setProf = (i: number, part: Partial<Contact>) => onChange({ professors: a.professors.map((p, k) => (k === i ? { ...p, ...part } : p)) });
  const portal = webAddress(a.portal);

  return (
    <article className="pass" aria-label={a.name}>
      <div className="pass-main">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-xl break-words">{a.page ? <Link className="underline-offset-4 hover:underline" href={a.page}>{a.name}</Link> : a.name}</h3>
            {a.programme && <p className="text-muted break-words">{a.programme}</p>}
          </div>
          <select aria-label={`Status of ${a.name}`} value={a.status} onChange={(e) => onChange({ status: e.target.value as Status })} className={`min-h-10 rounded-full px-4 text-sm font-semibold text-on-tint ${TINT[a.status]}`}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <div>
            <p className="text-sm font-medium">{a.docs.length ? `${ready} of ${a.docs.length} documents ready` : "No documents listed"}</p>
            <div aria-hidden className="mt-2 flex h-2.5 gap-1">{a.docs.map((d, i) => <span key={i} className={`min-w-0 flex-1 rounded-full ${PAPER[d.state]}`} />)}</div>
          </div>
          <div className="text-sm">
            <p className="font-medium">{a.professors.length ? "Professors" : "No professor added"}</p>
            {a.professors.slice(0, 2).map((p, i) => <p key={i} className="truncate text-muted">{p.name || "No name yet"}: {p.state.toLowerCase()}</p>)}
            {a.professors.length > 2 && <p className="text-muted">and {a.professors.length - 2} more</p>}
          </div>
        </div>
        <button type="button" aria-expanded={open} onClick={onToggle} className="btn btn-quiet mt-5 !min-h-10 !px-4 text-sm">{open ? "Close" : "Update"}<span className="sr-only">: {a.name}</span></button>
      </div>
      <div className="pass-stub">
        {left !== null && waiting && left >= 0 ? (
          <><strong className={`text-5xl [font-stretch:118%] ${left <= 14 ? "text-pin" : ""}`}>{left}</strong><span className="font-medium">{left === 1 ? "day left" : "days left"}</span></>
        ) : <strong className="text-lg">{left !== null && waiting ? "Date passed" : waiting ? "No deadline yet" : a.status}</strong>}
        {a.deadline && <span className="text-sm text-muted">{formatDate(a.deadline)}</span>}
      </div>

      {open && (
        <div className="pass-more pop">
          <div className="grid gap-4 md:grid-cols-[1.3fr_1.3fr_11rem]">
            <label className="text-sm font-semibold">Name <input className="field mt-1 font-normal" maxLength={200} value={a.name} onChange={(e) => e.target.value && onChange({ name: e.target.value })} /></label>
            <label className="text-sm font-semibold">Programme <input className="field mt-1 font-normal" maxLength={200} value={a.programme} onChange={(e) => onChange({ programme: e.target.value })} /></label>
            <label className="text-sm font-semibold">Deadline <input type="date" className="field mt-1 font-normal" value={a.deadline} onChange={(e) => onChange({ deadline: e.target.value })} /></label>
            <label className="text-sm font-semibold md:col-span-2">Application portal
              <input type="url" className="field mt-1 font-normal" maxLength={500} placeholder="https://" value={a.portal} onChange={(e) => onChange({ portal: e.target.value })} />
            </label>
            {portal && <a className="btn btn-quiet self-end" href={portal} target="_blank" rel="noreferrer">Open portal</a>}
          </div>

          <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-2">
            <section>
              <h4 className="font-bold">Documents</h4>
              <ul className="mt-2 grid gap-2">
                {a.docs.map((d, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <input aria-label="Document" className="field min-w-0" maxLength={200} placeholder="Name of the document" value={d.name} onChange={(e) => setDoc(i, { name: e.target.value })} />
                    <select aria-label={`State of ${d.name || "document"}`} className={`min-h-11 shrink-0 rounded-full px-3 text-sm font-medium text-on-tint ${PAPER[d.state]}`} value={d.state} onChange={(e) => setDoc(i, { state: e.target.value as Doc["state"] })}>{DOC_STATES.map((s) => <option key={s}>{s}</option>)}</select>
                    <Remove what={d.name || "document"} onClick={() => onChange({ docs: a.docs.filter((_, k) => k !== i) })} />
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn-quiet mt-3 !min-h-10 text-sm" onClick={() => onChange({ docs: [...a.docs, { name: "", state: "To do" }] })}>Add a document</button>
            </section>
            <section>
              <h4 className="font-bold">Professors</h4>
              <ul className="mt-2 grid gap-4">
                {a.professors.map((p, i) => (
                  <li key={i} className="grid grid-cols-2 gap-2 border-b border-line pb-4">
                    <input aria-label="Professor's name" className="field" maxLength={200} placeholder="Name" value={p.name} onChange={(e) => setProf(i, { name: e.target.value })} />
                    <input aria-label="Professor's email" type="email" className="field" maxLength={200} placeholder="Email" value={p.email} onChange={(e) => setProf(i, { email: e.target.value })} />
                    <select aria-label="Where it stands" className="field" value={p.state} onChange={(e) => { const state = e.target.value as Contact["state"]; setProf(i, { state, ...(DATED.includes(state) && today && { date: today }) }); }}>{PROF_STATES.map((s) => <option key={s}>{s}</option>)}</select>
                    <input aria-label="Day of the last contact" type="date" className="field" value={p.date} onChange={(e) => setProf(i, { date: e.target.value })} />
                    <textarea aria-label="Latest update" rows={2} maxLength={2000} className="field col-span-2" placeholder="Latest update: what they said, what you promised" value={p.note} onChange={(e) => setProf(i, { note: e.target.value })} />
                    <div className="col-span-2 flex items-center justify-between">
                      {p.name && !p.email ? <a className="link text-sm" href={emailSearch(p.name, a.name)} target="_blank" rel="noreferrer">Find official email</a> : <Link className="link text-sm" href="/guides/email-a-professor">{p.state === "Emailed" ? "Follow-up template" : "Email templates"}</Link>}
                      <Remove what={p.name || "professor"} onClick={() => onChange({ professors: a.professors.filter((_, k) => k !== i) })} />
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn btn-quiet !min-h-10 text-sm" onClick={() => onChange({ professors: [...a.professors, { name: "", email: "", state: "To contact", date: "", note: "" }] })}>Add a professor</button>
                <Link className="btn btn-quiet !min-h-10 text-sm" href="/professors">Search professors</Link>
              </div>
            </section>
          </div>
          <label className="mt-8 block text-sm font-semibold">Notes
            <textarea rows={3} maxLength={5000} className="field mt-1 font-normal" placeholder="Application number, fee paid, interview date" value={a.note} onChange={(e) => onChange({ note: e.target.value })} />
          </label>
          <p className="mt-2 text-sm text-muted">Do not write passwords here. Changes are saved as you type.</p>
          <button type="button" className="mt-4 min-h-11 font-semibold text-pin underline-offset-4 hover:underline" onClick={onRemove}>Remove this application</button>
        </div>
      )}
    </article>
  );
}

const Remove = ({ what, onClick }: { what: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} aria-label={`Remove ${what}`} className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-sunk hover:text-ink">
    <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 2l10 10M12 2 2 12" /></svg>
  </button>
);
