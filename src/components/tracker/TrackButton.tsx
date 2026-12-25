"use client";
import Link from "next/link";
import { changeApplications, usePrefs } from "@/lib/store";
import { hasProfessor, newApplication, withProfessor } from "@/lib/tracker";

/** Starts an application to a university, and becomes a way to it once it is there. */
export function TrackButton({ name, page }: { name: string; page: string }) {
  const { prefs } = usePrefs();
  if (prefs.applications.some((a) => a.page === page)) return <Link href="/tracker" className="btn bg-butter text-on-tint">In your tracker</Link>;
  return <button type="button" className="btn btn-quiet" onClick={() => changeApplications((apps) => [...apps, newApplication({ name, page })])}>Track my application</button>;
}

export function TrackProfessor({ name, university, page }: { name: string; university: string; page?: string }) {
  const { prefs } = usePrefs();
  if (hasProfessor(prefs.applications, university, name)) return <Link href="/tracker" className="btn !min-h-10 !px-4 bg-butter text-sm text-on-tint">In your tracker</Link>;
  return <button type="button" className="btn btn-quiet !min-h-10 !px-4 text-sm" onClick={() => changeApplications((apps) => withProfessor(apps, university, name, page))}>Add to my tracker<span className="sr-only">: {name}</span></button>;
}
