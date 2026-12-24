import type { Metadata } from "next";
import Link from "next/link";
import { ThanksCard } from "@/components/ThanksCard";

/** Opened from SupportKori after a payment. Nothing on the site links here, and search engines are told to skip it. */
export const metadata: Metadata = { title: "Thank you", description: "Make your Abroad Ground supporter card.", robots: { index: false } };

export default function ThankYouPage() {
  return (
    <div className="wrap pt-6">
      <h1 className="text-[clamp(1.9rem,4vw,3rem)]">Thank you for your support</h1>
      <p className="mt-3 max-w-[60ch] text-lg">You help keep this site free and checked. Here is a boarding pass to your dream destination, to keep or share.</p>
      <ThanksCard />
      <h2 className="mt-12 text-2xl">Where to next?</h2>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
        <li><Link className="link" href="/find">Find scholarships open to you</Link></li>
        <li><Link className="link" href="/deadlines">See what closes this month</Link></li>
        <li><Link className="link" href="/help">Get help with your application</Link></li>
        <li><Link className="link" href="/checklist">Print the free checklist</Link></li>
      </ul>
    </div>
  );
}
