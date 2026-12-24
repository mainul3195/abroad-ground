import type { Metadata } from "next";
import { Suspense } from "react";
import { UniversityRankings } from "@/components/UniversityRankings";
import { opportunities, rankings, universities } from "@/lib/data";

export const metadata: Metadata = { title: "University rankings", description: "Five well-known university rankings side by side, what each one measures, and the funding at each university." };

const awards: Record<string, { id: string; name: string }[]> = {};
for (const { universityId, id, name, status } of opportunities) if (universityId && status === "active") (awards[universityId] ??= []).push({ id, name });

export default function RankingsPage() {
  return (
    <Suspense fallback={<div className="wrap min-h-screen pt-6"><h1 className="text-[clamp(1.9rem,4vw,3rem)]">University rankings</h1></div>}>
      <UniversityRankings rankings={rankings} universities={universities.map(({ id, name, country, city, url }) => ({ id, name, country, city, url }))} awards={awards} />
    </Suspense>
  );
}
