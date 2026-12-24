import Link from "next/link";
import { FUNDING_LABEL, LEVEL_LABEL } from "@/lib/format";
import type { Opportunity } from "@/lib/schema";
import { DeadlineText, Hosts } from "./OpportunityCard";

/** Awards as a plain table. `reason` says why each one is on the list. */
export function AwardTable({ awards, caption, reason }: { awards: Opportunity[]; caption: string; reason?: (o: Opportunity) => string }) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="sr-only">{caption}</caption>
      <thead className="text-sm text-muted">
        <tr>
          <th scope="col" className="py-2 pr-4 font-semibold">Award</th>
          <th scope="col" className="w-44 py-2 pr-4 font-semibold max-md:hidden">Level</th>
          <th scope="col" className="w-36 py-2 pr-4 font-semibold max-md:hidden">Funding</th>
          <th scope="col" className="w-48 py-2 font-semibold max-md:hidden">Deadline</th>
        </tr>
      </thead>
      <tbody>
        {awards.map((o) => {
          const levels = o.levels.map((l) => LEVEL_LABEL[l]).join(", ");
          return (
            <tr key={o.id} className="border-t-[1.5px] border-line align-top">
              <th scope="row" className="py-4 pr-4 font-normal max-md:pr-0">
                <span className="block text-sm text-muted"><Hosts o={o} /></span>
                <Link href={`/opportunity/${o.id}`} className="text-lg font-semibold underline-offset-4 hover:underline">{o.name}</Link>
                <span className="mt-1 block max-w-[62ch]">{o.summary}</span>
                {reason && <span className="mt-1 block text-sm text-muted">{reason(o)}</span>}
                <span className="mt-2 block text-sm md:hidden">{FUNDING_LABEL[o.funding]}. {levels}. <DeadlineText o={o} /></span>
              </th>
              <td className="py-4 pr-4 max-md:hidden">{levels}</td>
              <td className="py-4 pr-4 max-md:hidden">{FUNDING_LABEL[o.funding]}</td>
              <td className="py-4 max-md:hidden"><DeadlineText o={o} /></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
