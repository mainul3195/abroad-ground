import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfessorSearch } from "@/components/ProfessorSearch";
import { universities } from "@/lib/data";

export const metadata: Metadata = { title: "Find a professor", description: "Describe your research interest or paste a paper title, and see professors who work on it, with their recent papers." };

export default function ProfessorsPage() {
  const list = universities.flatMap(({ name, country, url, openalex }) => (openalex ? [{ name, country, url, openalex }] : []));
  return (
    <Suspense fallback={<div className="wrap min-h-screen pt-6"><h1 className="text-[clamp(1.9rem,4vw,3rem)]">Find a professor</h1></div>}>
      <ProfessorSearch universities={list} />
    </Suspense>
  );
}
