import Link from "next/link";
import type { Rankings } from "@/lib/schema";

export function RankingGuide({ sources }: { sources: Rankings["sources"] }) {
  return (
    <section className="py-14 sm:py-28">
      <div className="wrap grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="display max-w-[14ch]">Which ranking fits you?</h2>
          <p className="mt-5 max-w-[44ch] text-lg">Each one measures something different, so results differ. Hong Kong Polytechnic University is 5th in Leiden and 184th in CWUR.</p>
          <Link href="/rankings" className="btn btn-main mt-6">See the rankings</Link>
        </div>
        <ul>
          {sources.map((s) => (
            <li key={s.id} className="border-t-[1.5px] border-line last:border-b-[1.5px]">
              <Link href={`/rankings?by=${s.id}`} className="grid gap-x-6 gap-y-1 py-4 hover:text-sea-deep sm:grid-cols-[13rem_1fr]">
                <span className="text-lg font-semibold">{s.name}</span>
                <span>{s.best}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
