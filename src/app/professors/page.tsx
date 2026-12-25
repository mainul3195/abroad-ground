import type { Metadata } from "next";
import Link from "next/link";
import { ProfessorSearch } from "@/components/ProfessorSearch";
import { Support } from "@/components/Support";
import { hasPage, universities } from "@/lib/data";

export const metadata: Metadata = { title: "Find a professor by research interest", description: "Type your research interest or a paper title and see professors who work on it, their recent papers, and how to find their official email." };

export default function ProfessorsPage() {
  const list = universities.flatMap((u) => (u.openalex ? [{ name: u.name, country: u.country, url: u.url, openalex: u.openalex, page: hasPage(u) ? `/university/${u.id}/` : "" }] : []));
  return (
    <>
      <ProfessorSearch universities={list} />
      <section className="wrap mt-16 [&>*]:max-w-[70ch]">
        <h2 className="text-2xl">How to find a professor&apos;s email address</h2>
        <ol className="mt-4 grid list-decimal gap-3 pl-5">
          <li><strong>Start with the university&apos;s staff page.</strong> Search the full name together with the university name. &quot;Find official email&quot; next to each result does this for you.</li>
          <li><strong>Open a recent paper.</strong> Most journals print an email address for the corresponding author, usually on the first page or under the author list.</li>
          <li><strong>Check the ORCID profile or lab website.</strong> Both often name the current university, which helps when someone has moved.</li>
          <li><strong>Still nothing? Write to the department office.</strong> Ask who handles questions from future graduate students.</li>
          <li><strong>Don&apos;t guess an address.</strong> A guessed one may reach a stranger, or nobody at all.</li>
        </ol>
        <p className="mt-5">Then make the first email short: who you are, which of their papers you read, why your interest fits, and one clear question. <Link className="link" href="/guides/email-a-professor">Copy a template</Link>, or read <Link className="link" href="/guides/find-professor-email">more ways to find an address</Link>.</p>
        <div className="mt-12"><Support /></div>
      </section>
    </>
  );
}
