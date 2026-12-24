import { formatDate } from "@/lib/format";
import { JsonLd } from "./JsonLd";
import { newestCheck, webPage } from "@/lib/seo";
import type { Source } from "@/lib/schema";

/** The page's answer in a few sentences, with the day we checked it. */
export function ShortAnswer({ text, name, path, sources }: { text: string; name: string; path: string; sources: Source[] }) {
  const checked = newestCheck(sources);
  if (!text) return null;
  return (
    <div className="mt-5 max-w-[65ch] border-l-4 border-accent pl-4">
      <p>{text}</p>
      {checked && <p className="mt-1.5 text-sm text-muted">Checked <time dateTime={checked}>{formatDate(checked)}</time>, {sources.some((s) => s.kind === "official") ? "with official sources listed below" : "with secondary sources only"}.</p>}
      <JsonLd data={webPage({ name, path, description: text, checked })} />
    </div>
  );
}
