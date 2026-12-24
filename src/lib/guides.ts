export const GUIDES = [
  { id: "find-professor-email", title: "How to find a professor's email address", summary: "Five places to look, in order, and what to do when the address is hidden or old.", checked: "2026-12-25" },
  { id: "email-a-professor", title: "How to email a professor, with templates", summary: "A short first email for a PhD, a master's and a follow-up, ready to copy and change.", checked: "2026-12-25" },
  { id: "cost-to-study-abroad", title: "How much money do you need to study abroad?", summary: "The money you must show for a student visa, country by country, and where tuition is lowest.", checked: "2026-12-25" },
  { id: "scholarships-without-ielts", title: "Scholarships without IELTS", summary: "What official pages say, which other proof they take, and how to ask a university.", checked: "2026-12-25" },
] as const;
export type GuideId = (typeof GUIDES)[number]["id"];
