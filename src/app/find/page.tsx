import type { Metadata } from "next";
import { Suspense } from "react";
import { Finder } from "@/components/Finder";
import { opportunities } from "@/lib/data";

export const metadata: Metadata = { title: "Find an opportunity", description: "Filter scholarships by nationality, destination, level and funding." };

export default function FindPage() {
  return (
    <Suspense fallback={<div className="wrap min-h-screen pt-6"><h1 className="text-[clamp(1.9rem,4vw,3rem)]">Find an opportunity</h1></div>}>
      <Finder opportunities={opportunities} />
    </Suspense>
  );
}
