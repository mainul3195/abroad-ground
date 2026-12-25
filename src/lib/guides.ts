export const GUIDES = [
  { id: "find-professor-email", title: "How to find a professor's email address", summary: "Five places to look, in order, and what to do when the address is hidden or old.", checked: "2026-12-25" },
  { id: "email-a-professor", title: "How to email a professor, with templates", summary: "A short first email for a PhD, a master's and a follow-up, ready to copy and change.", checked: "2026-12-25" },
  { id: "cost-to-study-abroad", title: "How much money do you need to study abroad?", summary: "The money you must show for a student visa, country by country, and where tuition is lowest.", checked: "2026-12-25" },
  { id: "scholarships-without-ielts", title: "Scholarships without IELTS", summary: "What official pages say, which other proof they take, and how to ask a university.", checked: "2026-12-25" },
  { id: "work-while-studying", title: "Work hours for international students by country", summary: "How much you can work on a student visa, and how long you can stay after graduation.", checked: "2026-12-25" },
  { id: "motivation-letter", title: "How to write a motivation letter for a scholarship", summary: "A plan to fill in, weak and strong sentences side by side, and a last check.", checked: "2026-12-25" },
  { id: "recommendation-letter", title: "How to ask for a recommendation letter", summary: "Who to ask, what to send them, and three emails to copy.", checked: "2026-12-25" },
  { id: "student-visa-pauses", title: "Which countries cannot get a US or UK student visa?", summary: "The full lists, who is still allowed, and where to apply instead.", checked: "2026-12-25" },
  { id: "france-tuition-fees", title: "France tuition fees for non-EU students", summary: "What you pay in 2026-2027, who still pays the French rate, and how to ask for a waiver.", checked: "2026-12-25" },
] as const;
export type GuideId = (typeof GUIDES)[number]["id"];
