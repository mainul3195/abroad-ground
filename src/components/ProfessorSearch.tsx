"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { flag, placeByCode, placeName } from "@/lib/places";
import { emailSearch, FIELDS, findProfessors, keywords, SearchError, type Match, type Search } from "@/lib/professors";
import { PlacePicker } from "./PlacePicker";
import { TrackProfessor } from "./tracker/TrackButton";
import { WithStartParams, type Params } from "./WithSearchParams";

type Uni = { name: string; country: string; url: string; openalex: string; page?: string };
type Result = { state: "idle" } | { state: "busy" } | { state: "done"; list: Match[] } | { state: "failed"; reason: "limit" | "down" };
const PAGE = 15;

type Props = { universities: Uni[] };
export const ProfessorSearch = (props: Props) => <WithStartParams>{(params) => <View {...props} params={params} />}</WithStartParams>;

function View({ universities, params }: Props & { params: Params }) {
  const [text, setText] = useState(params.get("q") ?? "");
  const [countries, setCountries] = useState(() => (params.get("to") ?? "").split(",").filter((c) => placeByCode(c)));
  const [institution, setInstitution] = useState(params.get("at") ?? "");
  const [field, setField] = useState(params.get("field") ?? "");
  const [result, setResult] = useState<Result>({ state: "idle" });
  const [shown, setShown] = useState(PAGE);
  const [problem, setProblem] = useState("");
  const running = useRef<AbortController | null>(null);
  const known = useMemo(() => new Map(universities.map((u) => [u.openalex, u])), [universities]);
  const choices = useMemo(() => universities.filter((u) => !countries.length || countries.includes(u.country)), [universities, countries]);

  async function run(search: Search) {
    running.current?.abort();
    const control = (running.current = new AbortController());
    setResult({ state: "busy" });
    setShown(PAGE);
    try {
      const list = await findProfessors(search, control.signal);
      if (!control.signal.aborted) setResult({ state: "done", list });
    } catch (error) {
      if (control.signal.aborted) return;
      if (!(error instanceof SearchError)) console.error(error);
      setResult({ state: "failed", reason: error instanceof SearchError ? error.reason : "down" });
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!keywords(text).length && !(field && (institution || countries.length))) {
      setProblem("Write a topic or a paper title. Or choose a subject together with a country or university.");
      return;
    }
    setProblem("");
    const next = new URLSearchParams();
    if (text.trim() && text.length <= 300) next.set("q", text.trim());
    if (countries.length) next.set("to", countries.join(","));
    if (institution) next.set("at", institution);
    if (field) next.set("field", field);
    window.history.replaceState(null, "", `?${next}`);
    void run({ text, countries, institution: institution || undefined, field: field || undefined });
  }

  useEffect(() => () => running.current?.abort(), []);

  function changeCountries(codes: string[]) {
    setCountries(codes);
    const chosen = universities.find((u) => u.openalex === institution);
    if (chosen && codes.length && !codes.includes(chosen.country)) setInstitution("");
  }

  return (
    <div className="wrap pt-6">
      <h1 className="text-[clamp(1.9rem,4vw,3rem)]">Find a professor by research interest</h1>
      <p className="mt-3 max-w-[62ch] text-lg">Describe what you want to research, or paste the title of your paper. You get people who published on it in the last few years, with the papers that match.</p>

      <form onSubmit={submit} className="mt-6 grid items-start gap-4 rounded-xl bg-sunk p-5 sm:p-6 md:grid-cols-3">
        <label className="block font-semibold md:col-span-3">
          Research interest, paper title or abstract
          <textarea className="field mt-1.5 min-h-24 font-normal" rows={3} maxLength={2000} placeholder="Example: low-cost water filters for arsenic in groundwater" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <PlacePicker multiple max={8} label="Countries" placeholder="Anywhere. Add countries to narrow it" value={countries} onChange={changeCountries} />
        <label className="block font-semibold">
          University
          <select className="field mt-1.5 font-normal" value={institution} onChange={(e) => setInstitution(e.target.value)}>
            <option value="">Any university</option>
            {choices.map((u) => <option key={u.name} value={u.openalex}>{u.name}{countries.length === 1 ? "" : `, ${placeName(u.country)}`}</option>)}
          </select>
        </label>
        <label className="block font-semibold">
          Subject
          <select className="field mt-1.5 font-normal" value={field} onChange={(e) => setField(e.target.value)}>
            <option value="">Any subject</option>
            {FIELDS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <div className="md:col-span-3">
          {problem && <p role="alert" className="mb-3 font-semibold">{problem}</p>}
          <button type="submit" className="btn btn-main" disabled={result.state === "busy"}>{result.state === "busy" ? "Searching" : "Find professors"}</button>
          <p className="mt-3 text-sm text-muted">Your words are sent to OpenAlex, a non-profit index of research, to run the search. Leave out anything private or unpublished.</p>
        </div>
      </form>

      <div aria-live="polite" className="mt-8">
        {result.state === "busy" && <p className="text-lg">Reading recent papers.</p>}
        {result.state === "failed" && (
          <p className="text-lg">{result.reason === "limit"
            ? "The free daily searches for your internet connection are used up. Try again tomorrow, or use another connection."
            : "The research index did not answer. Check your connection and search again."}</p>
        )}
        {result.state === "done" && result.list.length === 0 && <p className="text-lg">Nobody matches. Use fewer or more common words, or remove the university or a country.</p>}
        {result.state === "done" && result.list.length > 0 && <p className="text-lg"><strong>{result.list.length} people</strong>, best match first.</p>}
      </div>

      {result.state === "done" && (
        <ol className="mt-4">
          {result.list.slice(0, shown).map((m) => {
            const at = m.institution.id.slice(m.institution.id.lastIndexOf("/") + 1);
            return (
              <li key={m.id} className="grid gap-x-10 gap-y-3 border-t-[1.5px] border-line py-5 md:grid-cols-[1fr_1.4fr]">
                <div>
                  <h2 className="text-xl">{m.name}</h2>
                  <p className="text-muted">{m.institution.country_code && <span aria-hidden>{flag(m.institution.country_code)} </span>}{m.institution.display_name}</p>
                  {m.lead && <p className="mt-1 text-sm">Led one of the matching papers</p>}
                  <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
                    <a className="link font-semibold" href={emailSearch(m.name, m.institution.display_name, known.get(at)?.url)} target="_blank" rel="noreferrer">Find official email</a>
                    <a className="link" href={m.id} target="_blank" rel="noreferrer">All papers ({m.works})</a>
                    {m.orcid && <a className="link" href={m.orcid} target="_blank" rel="noreferrer">ORCID profile</a>}
                  </p>
                  <p className="mt-3"><TrackProfessor name={m.name} university={known.get(at)?.name ?? m.institution.display_name} page={known.get(at)?.page} /></p>
                </div>
                <div>
                  {m.papers.length > 0 && (
                    <ul className="grid gap-2">
                      {m.papers.map((p) => <li key={p.url}><a className="underline-offset-4 hover:underline" href={p.url} target="_blank" rel="noreferrer">{p.title}</a> <span className="text-muted">{p.year}</span></li>)}
                    </ul>
                  )}
                  {m.topics.length > 0 && <p className="mt-2 text-sm text-muted">Works on: {m.topics.join(", ")}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {result.state === "done" && result.list.length > shown && <button type="button" className="btn btn-quiet mt-3" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, result.list.length - shown)} more</button>}

      <section className="mt-16 border-t-[1.5px] border-line pt-8">
        <h2 className="text-2xl">Before you write to someone</h2>
        <ul className="mt-3 grid max-w-[70ch] list-disc gap-2 pl-5">
          <li>The index does not know job titles. Check on the university page that the person is a professor and still works there.</li>
          <li>Two people with the same name are sometimes mixed up. Make sure the papers belong to the person you found.</li>
          <li>Take the email address from the university&apos;s own page. &quot;Find official email&quot; searches there for you.</li>
          <li>Read one of the papers first and mention it. <Link className="link" href="/prepare">See how to prepare your application</Link>.</li>
        </ul>
        <p className="mt-5 text-sm text-muted">Papers and people from <a className="link" href="https://openalex.org" target="_blank" rel="noreferrer">OpenAlex</a>, free to reuse under CC0.</p>
      </section>
    </div>
  );
}
