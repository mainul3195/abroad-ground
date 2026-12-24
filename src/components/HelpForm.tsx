"use client";
import { useState } from "react";
import { EMPTY_REQUEST, helpEmail, missing, NEEDS, type HelpRequest } from "@/lib/help";
import { placeName } from "@/lib/places";
import { CONTACT } from "@/lib/seo";
import { usePrefs } from "@/lib/store";
import { CopyText } from "./CopyText";
import { PlacePicker } from "./PlacePicker";
import { WithStartParams, type Params } from "./WithSearchParams";

const NAMES = { nationality: "your nationality", level: "the level", subject: "your subject or programme" };
export const HelpForm = () => <WithStartParams>{(params) => <View params={params} />}</WithStartParams>;

function View({ params }: { params: Params }) {
  const { prefs: { passport }, update } = usePrefs();
  const [form, setForm] = useState<HelpRequest>({ ...EMPTY_REQUEST, award: params.get("award") ?? "" });
  const [tried, setTried] = useState(false);
  const [ready, setReady] = useState(false);
  const request = { ...form, nationality: passport ? placeName(passport) : "" };
  const gaps = missing(request);
  const email = helpEmail(request);
  const set = (change: Partial<HelpRequest>) => { setForm({ ...form, ...change }); setReady(false); };
  const text = (key: Exclude<keyof HelpRequest, "needs" | "message" | "level">, label: string, placeholder: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block font-semibold">{label}<input className="field mt-1.5 font-normal" maxLength={200} placeholder={placeholder} value={form[key]} onChange={(e) => set({ [key]: e.target.value })} {...extra} /></label>
  );

  return (
    <form
      className="grid max-w-[46rem] gap-5 rounded-xl bg-sunk p-5 sm:p-6"
      onSubmit={(e) => { e.preventDefault(); setTried(true); setReady(!gaps.length); }}
    >
      <div className="grid items-start gap-5 sm:grid-cols-2">
        {text("name", "Name you go by (optional)", "First name is enough", { autoComplete: "given-name" })}
        <PlacePicker label="Your nationality" placeholder="Type a country" value={passport ? [passport] : []} onChange={([code]) => { update({ passport: code ?? null }); setReady(false); }} />
        <label className="block font-semibold">
          Level
          <select className="field mt-1.5 font-normal" value={form.level} onChange={(e) => set({ level: e.target.value })}>
            <option value="">Choose one</option>
            {["Bachelor's", "Master's", "PhD", "Research stay", "Not sure yet"].map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        {text("subject", "Subject or programme", "Example: MSc Data Science")}
        {text("universities", "Target universities or countries", "Example: KTH, Lund, or Sweden")}
        {text("award", "Scholarship, if you have one in mind", "Example: SI Scholarship")}
        {text("start", "When you want to start", "Example: September 2027")}
        {text("background", "Last degree and grade", "Example: BSc Physics, 3.4 of 4")}
        {text("test", "English or other tests", "Example: IELTS 7.0, or none yet")}
        {text("money", "How you plan to pay", "Example: need full funding")}
      </div>
      <fieldset>
        <legend className="mb-1 font-semibold">What do you need help with?</legend>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {NEEDS.map((n) => (
            <label key={n} className="flex min-h-11 items-center gap-2.5">
              <input type="checkbox" className="size-4.5 accent-[var(--sea-deep)]" checked={form.needs.includes(n)} onChange={(e) => set({ needs: e.target.checked ? [...form.needs, n] : form.needs.filter((x) => x !== n) })} />{n}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block font-semibold">
        Anything else
        <textarea className="field mt-1.5 min-h-28 font-normal" rows={4} maxLength={1200} placeholder="What have you done so far, and where are you stuck?" value={form.message} onChange={(e) => set({ message: e.target.value })} />
      </label>
      <p className="text-sm">Leave out passport numbers, passwords and bank details. We never need them.</p>
      <div>
        {tried && gaps.length > 0 && <p role="alert" className="mb-3 font-semibold">Please add {new Intl.ListFormat("en-GB").format(gaps.map((g) => NAMES[g]))}.</p>}
        <button type="submit" className="btn btn-main">Prepare my email</button>
      </div>
      <div aria-live="polite">
        {ready && (
          <div className="rounded-xl bg-surface p-5">
            <p className="text-lg font-semibold">Your email is ready. Send it from your own account</p>
            <p className="mt-1">We reply to the address you send it from.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a className="btn btn-main" href={email.mailto}>Open my email app</a>
              <a className="btn btn-quiet" href={email.gmail} target="_blank" rel="noreferrer">Open in Gmail</a>
              <CopyText text={email.body} label="the email text" />
            </div>
            <p className="mt-4 text-sm">Nothing opened? Copy the text and send it to <a className="link" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
            <pre className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-paper p-4 font-sans text-sm">{email.body}</pre>
          </div>
        )}
      </div>
    </form>
  );
}
