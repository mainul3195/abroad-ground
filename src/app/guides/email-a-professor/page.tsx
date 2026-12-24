import type { Metadata } from "next";
import Link from "next/link";
import { CopyText } from "@/components/CopyText";
import { Guide } from "@/components/Guide";
import { pageTitle, sharePicture } from "@/lib/seo";

export const metadata: Metadata = { title: pageTitle("How to email a professor: 3 templates"), description: "How to write a first email to a professor for a PhD or master's abroad. Three short templates to copy, a subject line that works, and mistakes to avoid.", ...sharePicture("guide-email-a-professor", "How to email a professor, with templates") };

const TEMPLATES = [
  {
    name: "First email for a PhD",
    subject: "Prospective PhD student, autumn [year]: [your topic]",
    body: `Dear Professor [last name],

I am finishing a master's in [subject] at [university, country]. I read your [year] paper on [topic], and I would like to ask about [one specific point or question from it].

In my thesis I [what you did, with one result]. I used [method or tool], which is close to what your group does in [project or paper].

Do you plan to take new PhD students for [month and year]? If so, I would be glad to send a short research idea. My CV and transcript are attached.

Thank you for your time.

[Full name]
[Current university and degree]
[Link to a profile, paper or code, if you have one]`,
  },
  {
    name: "First email for a research master's",
    subject: "Question about a master's thesis in [topic], [year] entry",
    body: `Dear Professor [last name],

I am in the last year of a bachelor's in [subject] at [university, country], and I am applying to the [exact programme name] for [year].

Your work on [topic] is the main reason I chose this programme. I took [relevant course] and did a project on [what you built or measured].

Do master's students in this programme join your group for the thesis, and is there a course you suggest I prepare first?

My CV is attached. Thank you for your time.

[Full name]
[Current university and degree]`,
  },
  {
    name: "Follow-up after no reply",
    subject: "Re: [your first subject line]",
    body: `Dear Professor [last name],

I wrote on [date] about joining your group as a [PhD or master's] student in [year]. I know this is a busy time, so here is the short version: I work on [topic], and I would like to know whether you expect to take students for [month and year].

If someone else is the right person to ask, I would be grateful for the name.

Thank you,
[Full name]`,
  },
];

const PARTS = [
  ["Subject", "Say who you are and the topic. Leave out words like \"urgent\" or \"kind request\"."],
  ["Greeting", "Professor and the last name, spelled as on their page."],
  ["First two lines", "Your degree and university, then the paper of theirs you read and one real point about it."],
  ["Your fit", "One thing you have done that matches their work, with a result."],
  ["The question", "One question that can be answered in a line, such as whether they take students next year."],
  ["Attachments", "A CV of one or two pages, and a transcript if you have it. PDF files with your name in the file name."],
];

export default function EmailPage() {
  return (
    <Guide id="email-a-professor" answer={<p>Keep it under about 200 words. Say who you are, name one paper of theirs you read, show one thing you did that fits, and ask one clear question. Attach your CV. Write to one person at a time.</p>}>
      <section>
        <h2>Check before you write</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li>Read their page. Some professors say they are not taking students, or ask for a form instead of an email.</li>
          <li>Check how the programme admits people. In some, a committee decides and a professor cannot offer you a place. In others you need a supervisor before you apply.</li>
          <li>Read at least one recent paper well enough to ask a real question about it.</li>
        </ul>
      </section>
      <section className="wide">
        <h2>What goes in each part</h2>
        <dl className="mt-3">{PARTS.map(([part, what]) => <div key={part} className="border-t-[1.5px] border-line py-3 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-6"><dt className="font-semibold">{part}</dt><dd>{what}</dd></div>)}</dl>
      </section>
      <section className="wide">
        <h2>Templates to copy</h2>
        <p className="mt-2 max-w-[65ch]">Change everything in [brackets], and put the rest in your own words. Professors recognise a copied email.</p>
        <div className="mt-5 grid gap-6">
          {TEMPLATES.map((t) => (
            <div key={t.name} className="rounded-xl bg-surface p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl">{t.name}</h3><CopyText text={`Subject: ${t.subject}\n\n${t.body}`} label={t.name} /></div>
              <p className="mt-4"><strong>Subject:</strong> {t.subject}</p>
              <p className="mt-3 max-w-[65ch] whitespace-pre-line">{t.body}</p>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>When to send it, and how long to wait</h2>
        <p className="mt-3">Write some months before the application deadline, so there is time to talk. Send it on a weekday morning in their time zone. If you hear nothing after one to two weeks, send one follow-up. After that, move on to someone else. No reply usually means they are busy, not that your work is poor.</p>
      </section>
      <section>
        <h2>Common mistakes</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li>&quot;Dear Sir/Madam&quot;, or the wrong name left over from another email.</li>
          <li>Praise without detail, such as &quot;your research is very impressive&quot;.</li>
          <li>Asking for a scholarship in the first line. Ask about places first. Money comes next.</li>
          <li>Many large attachments, or a link that needs permission to open.</li>
        </ul>
        <p className="mt-4">Need the address? See <Link className="link" href="/guides/find-professor-email">how to find a professor&apos;s email</Link>, or <Link className="link" href="/professors">search professors by topic</Link>.</p>
      </section>
    </Guide>
  );
}
