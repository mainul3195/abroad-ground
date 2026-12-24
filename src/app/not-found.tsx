import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="wrap py-20">
      <h1 className="text-4xl">That page is not on our map</h1>
      <p className="mt-3 text-lg">The address may be mistyped, or the opportunity was removed.</p>
      <div className="mt-6 flex gap-3"><Link href="/" className="btn btn-main">Go to the globe</Link><Link href="/find" className="btn btn-quiet">Search opportunities</Link></div>
    </div>
  );
}
