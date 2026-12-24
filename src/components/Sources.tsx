import { formatDate } from "@/lib/format";
import type { Source } from "@/lib/schema";

export function Sources({ sources }: { sources: Source[] }) {
  return (
    <ul className="grid gap-2 text-sm">
      {sources.map((s) => (
        <li key={s.url}>
          <a className="link font-medium [overflow-wrap:anywhere]" href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
          <span className="block text-muted">{s.kind === "official" ? "Official source" : "Secondary source, confirm before relying on it"}. Checked {formatDate(s.checked)}.</span>
        </li>
      ))}
    </ul>
  );
}
