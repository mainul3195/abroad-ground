import type { Metadata } from "next";
import { UniversityRankings } from "@/components/UniversityRankings";
import { hasPage, opportunities, rankings, universities } from "@/lib/data";

export const metadata: Metadata = { title: "World university rankings side by side", description: "Compare well-known world university rankings in one table, see what each one measures, and find the scholarships each university offers." };

const awards: Record<string, { id: string; name: string }[]> = {};
for (const { universityId, id, name, status } of opportunities) if (universityId && status === "active") (awards[universityId] ??= []).push({ id, name });

export default function RankingsPage() {
  return (
    <UniversityRankings rankings={rankings} universities={universities.map((u) => ({ id: u.id, name: u.name, country: u.country, city: u.city, url: u.url, page: hasPage(u) }))} awards={awards} />
  );
}
