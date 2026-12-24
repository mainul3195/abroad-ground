import type { Metadata } from "next";
import { Suspense } from "react";
import { Compare } from "@/components/Compare";
import { countryFacts, opportunities } from "@/lib/data";

export const metadata: Metadata = { title: "Compare countries", description: "Funding, fees, visa rules and work rights side by side." };

export default function ComparePage() {
  return <Suspense fallback={<div className="min-h-screen" />}><Compare facts={Object.fromEntries(countryFacts)} opportunities={opportunities} /></Suspense>;
}
