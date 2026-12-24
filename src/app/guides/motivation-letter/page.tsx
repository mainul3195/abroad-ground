import type { Metadata } from "next";
import Link from "next/link";
import { CopyText } from "@/components/CopyText";
import { Guide } from "@/components/Guide";
import { pageTitle, sharePicture } from "@/lib/seo";

const TITLE = "How to write a motivation letter for a scholarship";
export const metadata: Metadata = { title: pageTitle(TITLE), description: "A plan for a scholarship motivation letter or statement of purpose: what each paragraph does, weak and strong sentences side by side, and a last check.", ...sharePicture("guide-motivation-letter", TITLE) };

const PLAN = `1. Opening (3 to 4 sentences)
The problem or question I want to work on:
One real moment that made it matter to me:
The programme and award I am applying for:

2. What I have done (1 to 2 paragraphs)
Project, job or course closest to this:
What I did myself, not the team:
The result, with a number if there is one:

3. Why this programme
Two courses, labs or people there that fit my aim:
What I cannot learn where I am now:

4. Why this award
What the funder says it wants:
Where my record shows the same thing:

5. After the degree
The first job or project I want:
Who gains from it, and where:`;

const PAIRS = [
  ["Since childhood I have been passionate about engineering.", "In my third year I rebuilt a water pump for our hostel, and I wanted to know why the first design had failed."],
  ["Your prestigious university is world famous.", "The course on groundwater modelling is what my own project was missing."],
  ["I am hardworking and a good leader.", "I ran a team of six volunteers and we tested 40 wells in two months."],
  ["I will serve my country after graduation.", "I plan to return to the water board, where nobody yet maps salt in shallow wells."],
];

export default function MotivationLetterPage() {
  return (
    <Guide id="motivation-letter" answer={<p>Answer three questions in one to two pages: what you want to work on, what you have already done about it, and why this programme and this funder fit. Use facts only you could write. Keep to the word limit on the official page.</p>}>
      <section>
        <h2>Motivation letter or statement of purpose?</h2>
        <p className="mt-3">They overlap, and offices use the words loosely. A <strong>statement of purpose</strong> is mostly for the university: your subject, research and fit. A <strong>motivation letter</strong> for a scholarship adds why the funder should choose you and what happens after the degree. If you need both, do not send the same text twice.</p>
      </section>
      <section>
        <h2>Read the funder first</h2>
        <p className="mt-3">Open the award&apos;s official page and copy its aims into your notes. Government awards often look for leadership, ties to home or work in certain fields. University awards look at grades and fit. Each paragraph should answer something on that list. <Link className="link" href="/find">Find awards open to you</Link>.</p>
      </section>
      <section className="wide">
        <h2>A plan to fill in</h2>
        <p className="mt-2 max-w-[65ch]">Write short notes after each line. When every line has a fact, turn the notes into paragraphs.</p>
        <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-sunk p-5 font-sans">{PLAN}</pre>
        <div className="mt-3"><CopyText text={PLAN} label="the plan" /></div>
      </section>
      <section className="wide">
        <h2>Weak and strong sentences</h2>
        <p className="mt-2 max-w-[65ch]">The examples are invented. The strong ones work because they hold a detail that can be checked.</p>
        <table className="mt-4 w-full border-collapse text-left align-top">
          <thead className="text-sm text-muted"><tr><th scope="col" className="w-1/2 py-2 pr-5 font-semibold">Weak</th><th scope="col" className="py-2 font-semibold">Stronger</th></tr></thead>
          <tbody>{PAIRS.map(([weak, strong]) => <tr key={weak} className="border-t-[1.5px] border-line align-top"><td className="py-3 pr-5 text-muted">{weak}</td><td className="py-3">{strong}</td></tr>)}</tbody>
        </table>
      </section>
      <section>
        <h2>A gap or a low grade</h2>
        <p className="mt-3">Give it one or two honest sentences: what happened, what changed, and the proof, such as better marks later. Do not blame a teacher, and do not hide it. The transcript shows it anyway.</p>
      </section>
      <section>
        <h2>Using AI tools</h2>
        <p className="mt-3">Some funders and universities limit or forbid AI-written text, so read their rule first. Asking a tool to check grammar is different from asking it to write your story. Text that could belong to anyone is weak even where it is allowed.</p>
      </section>
      <section>
        <h2>Last check</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li>The name of the programme, university and award is right in every copy.</li>
          <li>It fits the word or page limit, and the file name has your name in it.</li>
          <li>Every claim matches your CV and transcript.</li>
          <li>Someone who does not know your field can say what you want to do after reading it once.</li>
          <li>You read it aloud and cut each sentence you would not say.</li>
        </ul>
        <p className="mt-4">Next, <Link className="link" href="/guides/recommendation-letter">ask for your recommendation letters</Link>. They should support the same story.</p>
      </section>
    </Guide>
  );
}
