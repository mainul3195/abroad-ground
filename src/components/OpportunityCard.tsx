"use client";
import Link from "next/link";
import { daysBetween, formatDate, FUNDING_LABEL, LEVEL_LABEL } from "@/lib/format";
import { hostsOf, isPast, type Match } from "@/lib/match";
import { flag, placeName } from "@/lib/places";
import type { Opportunity } from "@/lib/schema";
import { usePrefs, useToday } from "@/lib/store";

export function SaveButton({ id, name }: { id: string; name: string }) {
  const { prefs, toggleSaved } = usePrefs();
  const saved = !!prefs.saved[id];
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggleSaved(id)}
      className={`btn !min-h-10 !px-3 text-sm ${saved ? "bg-butter text-on-tint" : "btn-quiet"}`}
    >
      <svg aria-hidden width="14" height="16" viewBox="0 0 14 16" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
        <path d="M2 1.5h10v13l-5-3.6-5 3.6z" strokeLinejoin="round" />
      </svg>
      {saved ? "Saved" : "Save"}
      <span className="sr-only">: {name}</span>
    </button>
  );
}

export function DeadlineText({ o }: { o: Opportunity }) {
  const today = useToday();
  const { date, status, text } = o.deadline;
  if (!date) return <span>{status === "varies" ? "Dates vary" : status === "unknown" ? "Date not confirmed" : "Next date not published"}</span>;
  if (today && isPast(o, today)) return <span className="text-muted">Closed {formatDate(date)}</span>;
  const days = today ? daysBetween(today, date) : null;
  return (
    <span title={text}>
      <span className="font-semibold">{formatDate(date)}</span>
      {status === "estimated" && " (not confirmed)"}
      {days !== null && days <= 60 && (
        <span className="ml-1.5 font-semibold text-pin">{days === 0 ? "closes today" : days === 1 ? "1 day left" : `${days} days left`}</span>
      )}
    </span>
  );
}

export function MatchNote({ match }: { match: Match }) {
  const look = {
    yes: { className: "bg-leaf", label: "Open to you" },
    check: { className: "bg-butter", label: "Check first" },
    no: { className: "bg-rose", label: "Not open to you" },
  }[match.verdict];
  return (
    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
      <span className={`rounded px-2 py-0.5 font-semibold text-on-tint ${look.className}`}>{look.label}</span>
      <span>{match.reason}</span>
    </p>
  );
}

export function Hosts({ o }: { o: Opportunity }) {
  const hosts = hostsOf(o);
  if (!hosts) return <>Several countries</>;
  if (hosts.length > 3) return <>{hosts.length} countries</>;
  return <>{hosts.map((h) => `${flag(h)} ${placeName(h)}`).join(", ")}</>;
}

export function OpportunityCard({ o, match }: { o: Opportunity; match?: Match | null }) {
  return (
    <article className="relative grid gap-3 border-t-[1.5px] border-line py-5 sm:grid-cols-[1fr_auto]">
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted"><Hosts o={o} /></p>
        <h3 className="mt-0.5 text-lg">
          <Link href={`/opportunity/${o.id}`} className="decoration-2 underline-offset-4 hover:underline">{o.name}</Link>
        </h3>
        <p className="mt-1.5 max-w-[68ch]">{o.summary}</p>
        <dl className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <div><dt className="inline text-muted">Level </dt><dd className="inline font-medium">{o.levels.map((l) => LEVEL_LABEL[l]).join(", ")}</dd></div>
          <div><dt className="inline text-muted">Funding </dt><dd className="inline font-medium">{FUNDING_LABEL[o.funding]}</dd></div>
          <div><dt className="inline text-muted">Deadline </dt><dd className="inline"><DeadlineText o={o} /></dd></div>
        </dl>
        {match && <div className="mt-2.5"><MatchNote match={match} /></div>}
      </div>
      <div className="sm:pt-5"><SaveButton id={o.id} name={o.name} /></div>
    </article>
  );
}
