import { SUPPORT_URL } from "@/lib/seo";
import { ShareButton } from "./ShareButton";

/** One quiet line at the end of a useful page. Never placed near a link to an official application. */
export function Support({ title = "Did this help you?", action = "Support this site" }: { title?: string; action?: string }) {
  return (
    <aside aria-label="Support this site" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-xl bg-sunk px-5 py-5 print:hidden">
      <div>
        <p className="text-lg font-semibold">{title}</p>
        <p className="max-w-[60ch]">Abroad Ground is free for everyone. You can chip in to keep it checked and up to date. It never changes which awards we list. bKash, Nagad and cards work, and sharing helps just as much.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <a className="btn btn-quiet" href={SUPPORT_URL} target="_blank" rel="noreferrer">{action}</a>
        <ShareButton label="Share this page" />
      </div>
    </aside>
  );
}
