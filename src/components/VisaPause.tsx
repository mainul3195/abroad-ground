import Link from "next/link";
import { inPlace, placeName } from "@/lib/places";
import { pauseAt } from "@/lib/visa-pauses";

/** Shown on a country page when it has stopped student visas for some nationalities. */
export function VisaPause({ host }: { host: string }) {
  const pause = pauseAt(host);
  if (!pause) return null;
  const names = pause.countries.map(placeName).sort((a, b) => a.localeCompare(b));
  return (
    <div className="mt-4 max-w-[65ch] rounded-2xl bg-butter p-5 text-on-tint">
      <p><strong>New student visas in {inPlace(host)} are paused for citizens of {names.length} places.</strong> {names.length <= 6 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}.` : ""}</p>
      <p className="mt-2"><Link className="underline underline-offset-4" href="/guides/student-visa-pauses">See the full list and who is exempt</Link></p>
    </div>
  );
}
