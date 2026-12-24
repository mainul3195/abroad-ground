import type { Metadata } from "next";
import Link from "next/link";
import { CopyText } from "@/components/CopyText";
import { Guide } from "@/components/Guide";
import { pageTitle, sharePicture } from "@/lib/seo";

const TITLE = "How to ask for a recommendation letter";
export const metadata: Metadata = { title: pageTitle("How to ask for a recommendation letter: 3 emails"), description: "Who to ask for a recommendation letter for study abroad, when to ask, what to send them, and three emails to copy: the request, the reminder and the thanks.", ...sharePicture("guide-recommendation-letter", TITLE) };

const EMAILS = [
  { name: "The request", subject: "Recommendation letter for [programme], due [date]", body: `Dear Professor [last name],

I took your course [course name] in [term and year], and you supervised my [thesis or project] on [topic].

I am applying for [programme] at [university], and for the [award name]. Would you be able to write a strong recommendation letter for me? It is due on [date], and you would upload it through a link that the university sends you.

I can send my CV, transcript, draft statement and a short list of the work I did with you. If you are too busy this term, I fully understand.

Thank you for your time.

[Full name]
[Student number, if they may need it]` },
  { name: "The reminder", subject: "Reminder: letter for [programme], due [date]", body: `Dear Professor [last name],

Thank you again for agreeing to write for me. This is a short reminder that the letter for [programme] is due on [date]. The upload link came from [sender address] on [day], and it sometimes lands in spam.

Please tell me if anything is missing from what I sent.

Best regards,
[Full name]` },
  { name: "The thanks", subject: "Thank you for your letter", body: `Dear Professor [last name],

The portal shows that your letter has arrived. Thank you for the time you gave to it.

I expect to hear from [university] in [month], and I will let you know the result.

Best regards,
[Full name]` },
];

export default function RecommendationLetterPage() {
  return (
    <Guide id="recommendation-letter" answer={<p>Ask someone who has seen your work closely, about six to eight weeks before the deadline. Send them everything they need in one email, and remind them a week before. A detailed letter from a lecturer who knows you beats a short one from a famous name.</p>}>
      <section>
        <h2>Who to ask</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li><strong>Your thesis or project supervisor</strong> comes first for a master&apos;s or PhD.</li>
          <li><strong>A lecturer whose course you did well in</strong>, if they know you by name.</li>
          <li><strong>A manager</strong>, if the award asks for work experience.</li>
          <li><strong>Not a relative or a family friend.</strong> Many forms rule them out.</li>
        </ul>
        <p className="mt-4">Check how many letters the award needs and who may write them. Some ask for academic referees only.</p>
      </section>
      <section>
        <h2>What to send them</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li>The exact name of the programme and award, and the deadline with its time zone.</li>
          <li>How the letter is sent: an upload link, a form, or a signed file on letterhead.</li>
          <li>Your CV, transcript and draft <Link className="link" href="/guides/motivation-letter">motivation letter</Link>.</li>
          <li>Three to five facts about your work with them. They may have taught hundreds of students since.</li>
        </ul>
      </section>
      <section className="wide">
        <h2>Three emails to copy</h2>
        <div className="mt-4 grid gap-8">
          {EMAILS.map((e) => (
            <div key={e.name}>
              <h3 className="text-lg">{e.name}</h3>
              <div className="mt-2 rounded-xl bg-sunk p-5"><p><strong>Subject:</strong> {e.subject}</p><pre className="mt-3 whitespace-pre-wrap font-sans">{e.body}</pre></div>
              <div className="mt-3"><CopyText text={`Subject: ${e.subject}\n\n${e.body}`} label={e.name.toLowerCase()} /></div>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>If they ask you to write it yourself</h2>
        <p className="mt-3">This happens often in some countries, but most universities want the referee&apos;s own words, and some check. Offer a list of facts and dates instead of a finished letter. The referee must decide what it says, and send it from their own work address.</p>
      </section>
      <section>
        <h2>If they say no, or go quiet</h2>
        <p className="mt-3">A polite no is useful, because a lukewarm letter does harm. Ask someone else the same day. If a referee is silent, send one reminder after a week, then call or visit. Keep one spare person in mind from the start.</p>
      </section>
      <section>
        <h2>Should you waive your right to read it?</h2>
        <p className="mt-3">Forms in the United States often ask this. If you waive it, readers know that the letter was written freely. Most applicants do. The choice is yours, and it should not decide your result.</p>
      </section>
    </Guide>
  );
}
