import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Checklist } from "@/components/Checklist";
import { PrintButton } from "@/components/PrintButton";
import { Support } from "@/components/Support";
import guide from "../../../knowledge/guide/preparation.json";

export const metadata: Metadata = { title: "Study abroad checklist to print", description: "A free study abroad application checklist: documents, statement of purpose, submitting, and a table to track each university. Tick it online or print it." };

const TRACK = ["University and programme", "Deadline", "Fee", "Professor or contact", "Letters sent", "Submitted", "Result"];

export default function ChecklistPage() {
  return (
    <div className="wrap pt-6">
      <div className="print:hidden"><Breadcrumbs trail={[{ name: "How to apply", path: "/prepare/" }, { name: "Checklist", path: "/checklist/" }]} /></div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[clamp(1.9rem,4vw,3rem)] print:text-3xl">Study abroad application checklist</h1>
        <PrintButton />
      </div>
      <p className="mt-3 max-w-[62ch] text-lg print:hidden">Free, with no sign-up. Ticks are saved on this device, and your copy prints with them.</p>
      <div className="mt-8 grid gap-x-14 gap-y-10 md:grid-cols-2 print:mt-4 print:grid-cols-2 print:gap-x-8 print:gap-y-5 print:text-[0.8rem]">
        <section><h2 className="mb-2 text-2xl print:text-lg">Documents</h2><Checklist items={guide.documents} /></section>
        <section><h2 className="mb-2 text-2xl print:text-lg">Submitting each application</h2><Checklist items={guide.steps} /></section>
        <section><h2 className="mb-2 text-2xl print:text-lg">Your statement answers</h2><Checklist items={guide.sop} /></section>
        <section><h2 className="mb-2 text-2xl print:text-lg">Before you email a professor</h2><Checklist items={guide.emailTips} /></section>
      </div>
      <section className="mt-12 print:mt-0 print:break-before-page">
        <h2 className="text-2xl">Your universities</h2>
        <p className="mt-2 print:hidden">Prefer to keep this on screen? <Link className="link" href="/tracker">Use the application tracker</Link>.</p>
        <p className="mt-2 max-w-[65ch]">{guide.shortlist.mix}. The deadline that counts is the one on the official page.</p>
        <div className="mt-4 overflow-x-auto pb-4" tabIndex={0} role="region" aria-label="Table to track applications">
          <table className="w-full min-w-[52rem] table-fixed border-collapse text-left text-sm print:min-w-0 print:text-xs">
            <thead><tr>{TRACK.map((h, i) => <th key={h} scope="col" className={`border border-line p-2 ${i ? "" : "w-[26%]"}`}>{h}</th>)}</tr></thead>
            <tbody>{Array.from({ length: 10 }, (_, i) => <tr key={i} className="h-14">{TRACK.map((h) => <td key={h} className="border border-line" />)}</tr>)}</tbody>
          </table>
        </div>
      </section>
      <p className="mt-4 text-sm text-muted">From abroadground.com. Based on “{guide.source.title}” by {guide.source.author}. {guide.source.note}</p>
      <p className="mt-4 print:hidden">Need the details behind each step? <Link className="link" href="/prepare">Read how to apply</Link>.</p>
      <div className="mt-12"><Support /></div>
    </div>
  );
}
