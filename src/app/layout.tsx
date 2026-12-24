import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { RatesProvider } from "@/components/RatesProvider";
import { rates } from "@/lib/data";
import "./globals.css";

const mona = Mona_Sans({ variable: "--font-mona", subsets: ["latin", "latin-ext"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: { default: "Abroad Ground: find where you can study and who will pay", template: "%s | Abroad Ground" },
  description: "Pick your nationality and see the scholarships, costs and visa rules open to you around the world, each with its source.",
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#e6f1f4" }, { media: "(prefers-color-scheme: dark)", color: "#0d2733" }],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mona.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="btn btn-main fixed left-3 top-3 z-50 -translate-y-20 focus:translate-y-0">Skip to content</a>
        <RatesProvider value={rates}>
          <Nav />
          <main id="main" className="flex-1">{children}</main>
        </RatesProvider>
        <footer className="mt-20 border-t-[1.5px] border-line py-8 text-sm text-muted">
          <div className="wrap flex flex-wrap justify-between gap-4">
            <p className="max-w-[60ch]">Rules and dates change. Always confirm on the official page before you apply or pay.</p>
            <Link className="link" href="/data">Where this data comes from</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
