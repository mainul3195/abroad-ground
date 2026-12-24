import type { Metadata } from "next";
import Link from "next/link";
import { Checklist } from "@/components/Checklist";
import { Support } from "@/components/Support";
import guide from "../../../knowledge/guide/preparation.json";

export const metadata: Metadata = { title: "How to apply to study abroad", description: "Step by step: choose universities, gather documents, write a statement of purpose and email professors. With a checklist you can tick off." };

const Bullets = ({ items }: { items: string[] }) => <ul className="mt-3 grid list-disc gap-1.5 pl-5">{items.map((i) => <li key={i}>{i}</li>)}</ul>;

export default function PreparePage() {
  return (
    <div className="wrap [&>*]:max-w-[66rem] pt-6">
      <h1 className="text-[clamp(1.9rem,4vw,3rem)]">How to apply to study abroad</h1>
      <p className="mt-3 max-w-[60ch] text-lg text-muted">Practical advice for a first application, from choosing universities to pressing submit. <Link className="link" href="/checklist">Print the checklist</Link>.</p>

      <section className="mt-12">
        <h2 className="text-2xl">Judge each university on four things</h2>
        <dl className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {guide.sarc.map((s, i) => (
            <div key={s.letter} className="flex gap-4">
              <span aria-hidden className={`grid size-12 shrink-0 place-items-center rounded-full text-xl font-bold text-on-tint ${["bg-rose", "bg-butter", "bg-leaf", "bg-lilac"][i]}`}>{s.letter}</span>
              <div><dt className="font-semibold">{s.name}</dt><dd>{s.ask}</dd></div>
            </div>
          ))}
        </dl>
        <p className="mt-6 max-w-[65ch]">Aim for {guide.shortlist.size}. {guide.shortlist.mix}.</p>
      </section>

      <section className="mt-14 grid gap-x-14 gap-y-10 md:grid-cols-2">
        <div><h2 className="mb-3 text-2xl">Documents</h2><Checklist items={guide.documents} /></div>
        <div>
          <h2 className="text-2xl">Ways graduate study is paid for</h2>
          <dl className="mt-3">{guide.funding.map((f) => <div key={f.name} className="border-t-[1.5px] border-line py-3"><dt className="font-semibold">{f.name}</dt><dd>{f.work}</dd></div>)}</dl>
        </div>
      </section>

      <section className="mt-14 grid gap-x-14 gap-y-10 md:grid-cols-2">
        <div>
          <h2 className="text-2xl">Statement of purpose</h2>
          <p className="mt-3">Answer these in order and you have a first draft:</p>
          <ol className="mt-3 grid list-decimal gap-1.5 pl-5">{guide.sop.map((q) => <li key={q}>{q}</li>)}</ol>
          <Bullets items={guide.sopTips} />
        </div>
        <div><h2 className="text-2xl">Emailing a professor</h2><Bullets items={guide.emailTips} /><p className="mt-3"><Link className="link" href="/guides/email-a-professor">Email templates to copy</Link></p></div>
      </section>

      <section className="mt-14 grid gap-x-14 gap-y-10 md:grid-cols-2">
        <div><h2 className="text-2xl">Submitting, step by step</h2><ol className="mt-3 grid list-decimal gap-1.5 pl-5">{guide.steps.map((s) => <li key={s}>{s}</li>)}</ol></div>
        <div><h2 className="text-2xl">Keep a record of</h2><Bullets items={guide.track} /><p className="mt-3">Store passwords in a password manager, not in the same file.</p></div>
      </section>
      <div className="mt-14"><Support /></div>
      <p className="mt-12 text-sm text-muted">Based on “{guide.source.title}” by {guide.source.author}. {guide.source.note}</p>
    </div>
  );
}
