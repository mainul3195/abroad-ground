import type { Metadata } from "next";
import Link from "next/link";
import { Guide } from "@/components/Guide";
import { pageTitle, sharePicture } from "@/lib/seo";

export const metadata: Metadata = { title: pageTitle("How to find a professor's email address"), description: "Where to find a professor's official email: the staff page, recent papers, lab website, ORCID and the department office. With search examples to copy.", ...sharePicture("guide-find-professor-email", "How to find a professor's email address") };

const PLACES = [
  ["University staff page", "The current official address", "The person moved, and the old page is still up"],
  ["Recent paper", "The address of the corresponding author", "The paper is some years old"],
  ["Lab or personal website", "Address, and often whether places are open", "It has not been updated for years"],
  ["ORCID profile", "Where they work now, sometimes an email", "The profile is empty or private"],
  ["Department office", "Who to ask, or an address by reply", "Nobody answers during holidays"],
];

export default function FindEmailPage() {
  return (
    <Guide id="find-professor-email" answer={<p>Look on the professor&apos;s own university staff page first. If it is not there, open their newest paper, where the corresponding author&apos;s email is usually printed. Then try their lab website, their ORCID profile and the department office.</p>}>
      <section>
        <h2>1. Search the university&apos;s own website</h2>
        <p className="mt-3">Put the full name in quotation marks and limit the search to the university&apos;s web address. For someone at Uppsala University, whose address is uu.se:</p>
        <p className="mt-3 rounded-lg bg-sunk px-4 py-3 font-semibold">&quot;First Last&quot; email site:uu.se</p>
        <p className="mt-3">Our <Link className="link" href="/professors">professor search</Link> writes this for you. Search by topic, then press &quot;Find official email&quot; next to a name.</p>
      </section>
      <section>
        <h2>2. Open their newest paper</h2>
        <p className="mt-3">Many journals mark one author with an envelope or a star. That is the corresponding author, and the address is on the first page or under the author list. If your professor is not that author, look at another paper where their name comes last, which in many sciences is the place of the group leader.</p>
      </section>
      <section>
        <h2>3. Look for a lab website or ORCID profile</h2>
        <p className="mt-3">A lab website often says more than the staff page: open positions, how to apply, and sometimes what to write in the subject line. Follow that exactly. An ORCID profile shows the current employer, so you know which university to search.</p>
      </section>
      <section>
        <h2>4. Ask the department office</h2>
        <p className="mt-3">Write one or two lines to the graduate office: who you want to reach, and why. Offices answer this often. Some departments want every applicant to go through a form, and they will tell you.</p>
      </section>
      <section className="wide">
        <h2>Which place to trust</h2>
        <div className="mt-4 overflow-x-auto pb-2" tabIndex={0} role="region" aria-label="Places to find an email">
          <table className="w-full min-w-[40rem] border-collapse text-left">
            <thead className="text-sm text-muted"><tr>{["Place", "What you get", "Be careful when"].map((h) => <th key={h} scope="col" className="py-2 pr-5 font-semibold">{h}</th>)}</tr></thead>
            <tbody>{PLACES.map(([place, get, care]) => <tr key={place} className="border-t-[1.5px] border-line align-top"><th scope="row" className="py-3 pr-5 font-semibold">{place}</th><td className="py-3 pr-5">{get}</td><td className="py-3 pr-5">{care}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section>
        <h2>Is it the right person?</h2>
        <p className="mt-3">Many researchers share a name. Before you write, match two things: the university and the topic. Open the paper you liked and check that the author&apos;s university is the one on the staff page, or an earlier one on their CV.</p>
      </section>
      <section>
        <h2>What to avoid</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li>Guessing the address from a pattern. It may reach a stranger or nobody.</li>
          <li>Paying for lists of professors&apos; emails. They are often old, and the owners did not agree to be on them.</li>
          <li>Sending the same message to many people in one department. They talk to each other.</li>
        </ul>
        <p className="mt-4">Found it? Read <Link className="link" href="/guides/email-a-professor">how to write the first email</Link>.</p>
      </section>
    </Guide>
  );
}
