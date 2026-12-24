import Link from "next/link";
import { breadcrumbs, type Crumb } from "@/lib/seo";
import { JsonLd } from "./JsonLd";

/** The last item is the current page. */
export function Breadcrumbs({ trail }: { trail: Crumb[] }) {
  const all = [{ name: "Home", path: "/" }, ...trail];
  return (
    <nav aria-label="Breadcrumb" className="text-sm">
      <ol className="flex flex-wrap gap-x-2 gap-y-1">
        {all.map((c, i) => (
          <li key={c.path} className="flex gap-x-2">
            {i > 0 && <span aria-hidden className="text-muted">/</span>}
            {i < all.length - 1 ? <Link className="link" href={c.path}>{c.name}</Link> : <span aria-current="page" className="text-muted">{c.name}</span>}
          </li>
        ))}
      </ol>
      <JsonLd data={breadcrumbs(all)} />
    </nav>
  );
}
