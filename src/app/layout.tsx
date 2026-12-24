import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import Link from "next/link";
import Script from "next/script";
import { JsonLd } from "@/components/JsonLd";
import { LandingCard } from "@/components/LandingCard";
import { Nav } from "@/components/Nav";
import { RatesProvider } from "@/components/RatesProvider";
import { countryFacts, rates } from "@/lib/data";
import { NAME, SITE, site, SUPPORT_URL } from "@/lib/seo";
import "./globals.css";

const mona = Mona_Sans({ variable: "--font-mona", subsets: ["latin", "latin-ext"], axes: ["wdth"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  applicationName: NAME,
  title: { default: "Study abroad: scholarships, costs and visas | Abroad Ground", template: `%s | ${NAME}` },
  description: `Find scholarships open to your nationality, compare study costs and visa rules in ${countryFacts.size} countries, and find professors in your field. Every fact has a source.`,
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: NAME, locale: "en_GB", url: "./" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = {
  themeColor: "#f5f5f7",
  colorScheme: "light",
};

/**
 * Filters are kept in the address with replaceState, and the counter takes each such change for a new page view, so
 * typing one word would count ten times. This listener runs first and hides changes that stay on the same page.
 */
const KEEP_FILTERS_OUT_OF_COUNTS = `window.navigation?.addEventListener("navigate", (e) => {
  if (e.navigationType === "replace" && e.destination.sameDocument && new URL(e.destination.url).pathname === location.pathname) e.stopImmediatePropagation();
});`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mona.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="btn btn-main print:hidden fixed left-3 top-3 z-[60] -translate-y-20 focus:translate-y-0">Skip to content</a>
        <RatesProvider value={rates}>
          <JsonLd data={site} />
          <Nav />
          <main id="main" className="flex-1">{children}</main>
        </RatesProvider>
        <footer className="print:hidden border-t border-line bg-paper py-10 text-sm text-muted">
          <div className="wrap flex flex-wrap justify-between gap-4">
            <p className="max-w-[60ch]">Abroad Ground is a free guide to scholarships, costs and visas for students of any nationality. Rules and dates change. Always confirm on the official page before you apply or pay.</p>
            <p className="flex flex-wrap gap-x-6 gap-y-2">
              <Link className="link" href="/help">Get help applying</Link>
              <Link className="link" href="/guides">Guides</Link>
              <Link className="link" href="/scholarships">Scholarship lists</Link>
              <Link className="link" href="/deadlines">Deadlines by month</Link>
              <Link className="link" href="/checklist">Printable checklist</Link>
              <Link className="link" href="/about">About</Link>
              <Link className="link" href="/data">Where this data comes from</Link>
              <a className="link" href={SUPPORT_URL} target="_blank" rel="noreferrer">Support this site</a>
            </p>
          </div>
        </footer>
        <LandingCard />
        {/* Cloudflare Web Analytics: visit counts without cookies. The token is public. */}
        {process.env.NODE_ENV === "production" && (
          <>
            <script dangerouslySetInnerHTML={{ __html: KEEP_FILTERS_OUT_OF_COUNTS }} />
            <Script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "b1d35bd30b3c4ba580f72ec7087c2ac3"}' />
          </>
        )}
      </body>
    </html>
  );
}
