/**
 * Professor search on OpenAlex, an open index of research papers. It runs in the visitor's browser, so the
 * results are always current and we keep no list of people.
 */
const API = "https://api.openalex.org";

export const FIELDS: [id: string, name: string][] = [
  ["11", "Agriculture and biology"], ["12", "Arts and humanities"], ["13", "Biochemistry and genetics"], ["14", "Business and management"],
  ["15", "Chemical engineering"], ["16", "Chemistry"], ["17", "Computer science"], ["18", "Decision sciences"], ["35", "Dentistry"],
  ["19", "Earth and planetary sciences"], ["20", "Economics and finance"], ["21", "Energy"], ["22", "Engineering"], ["23", "Environmental science"],
  ["36", "Health professions"], ["24", "Immunology and microbiology"], ["25", "Materials science"], ["26", "Mathematics"], ["27", "Medicine"],
  ["28", "Neuroscience"], ["29", "Nursing"], ["30", "Pharmacology"], ["31", "Physics and astronomy"], ["32", "Psychology"], ["33", "Social sciences"], ["34", "Veterinary"],
];

export type Where = { countries: string[]; institution?: string };
export type Search = Where & { text: string; field?: string };
type Institution = { id: string; display_name: string; country_code: string | null };
export type Work = {
  id: string; title: string | null; doi: string | null; publication_year: number;
  authorships: { author_position: string; is_corresponding?: boolean; author: { id: string | null; display_name: string }; institutions: Institution[] }[];
};
export type Author = {
  id: string; display_name: string; orcid: string | null; works_count: number;
  summary_stats: { h_index: number }; last_known_institutions: Institution[] | null; topics: { display_name: string }[] | null;
};
export type Paper = { title: string; year: number; url: string };
export type Match = { id: string; name: string; orcid: string | null; institution: Institution; topics: string[]; works: number; papers: Paper[]; lead: boolean };

const COMMON = new Set("a an and are as at based be by can do does for from how i in into is it its my new of on or our research study studies interested interest interests the their them this that to toward towards under using use via want we what when which with within without work working approach paper analysis".split(" "));

/** The words that carry the meaning, without repeats. Long abstracts are cut so the request stays small. */
export function keywords(text: string): string[] {
  const words = text.toLowerCase().normalize("NFKC").match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return [...new Set(words.filter((w) => w.length > 1 && !COMMON.has(w)))].slice(0, 24);
}

const place = ({ countries, institution }: Where) =>
  institution ? `authorships.institutions.id:${institution}` : countries.length ? `authorships.institutions.country_code:${countries.join("|").toLowerCase()}` : "";
const short = (id: string) => id.slice(id.lastIndexOf("/") + 1);
const here = (list: Institution[] | null, { countries, institution }: Where) =>
  list?.find((i) => (institution ? short(i.id) === institution : !countries.length || (i.country_code !== null && countries.includes(i.country_code))));

/**
 * Scores the people behind a list of papers, best match first in the list. The last or corresponding author usually
 * leads the group, so those count more than authors in the middle.
 */
export function scoreAuthors(works: Work[], where: Where) {
  const people = new Map<string, { score: number; papers: Paper[]; lead: boolean }>();
  works.forEach((work, rank) => {
    if (!work.title || work.authorships.length > 30) return; // very large teams say little about one person
    for (const a of work.authorships) {
      if (!a.author.id || !here(a.institutions, where)) continue; // some co-authors are not identified
      const lead = a.author_position === "last" || Boolean(a.is_corresponding);
      const weight = a.author_position === "last" ? 1 : lead ? 0.8 : a.author_position === "first" ? 0.5 : 0.35;
      const p = people.get(a.author.id) ?? { score: 0, papers: [], lead: false };
      p.score += weight / (1 + rank / 12);
      p.papers.push({ title: work.title.replace(/<[^>]+>/g, ""), year: work.publication_year, url: work.doi ?? work.id });
      p.lead ||= lead;
      people.set(a.author.id, p);
    }
  });
  return people;
}

/** Adds profile details, drops people who have moved away, and lowers those with a short record, who are often students. */
export function rankMatches(people: ReturnType<typeof scoreAuthors>, authors: Author[], where: Where): Match[] {
  return authors
    .flatMap((a) => {
      const p = people.get(a.id);
      const institution = here(a.last_known_institutions, where);
      if (!p || !institution) return [];
      const record = 0.25 + 0.75 * Math.min(1, a.summary_stats.h_index / 12);
      return [{ order: p.score * record, match: { id: a.id, name: a.display_name, orcid: a.orcid, institution, topics: (a.topics ?? []).slice(0, 3).map((t) => t.display_name), works: a.works_count, papers: p.papers.slice(0, 3), lead: p.lead && a.summary_stats.h_index >= 8 } }];
    })
    .sort((x, y) => y.order - x.order)
    .map((x) => x.match);
}

export class SearchError extends Error {
  constructor(public reason: "limit" | "down") { super(reason); }
}

async function get<T>(path: string, params: Record<string, string>, signal: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API}/${path}?${new URLSearchParams(params)}`, { signal });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new SearchError("down");
  }
  if (!response.ok) throw new SearchError(response.status === 429 ? "limit" : "down");
  return response.json() as Promise<T>;
}

export async function findProfessors(search: Search, signal: AbortSignal): Promise<Match[]> {
  const words = keywords(search.text);
  const year = new Date().getFullYear();
  const filter = [
    `publication_year:${year - 4}-${year}`,
    place(search),
    search.field && `primary_topic.field.id:${search.field}`,
    words.length > 0 && `title_and_abstract.search:${words.join("|")}`,
  ].filter(Boolean).join(",");

  let people: ReturnType<typeof scoreAuthors>;
  if (words.length) {
    const { results } = await get<{ results: Work[] }>("works", { filter, sort: "relevance_score:desc", per_page: "75", select: "id,title,doi,publication_year,authorships" }, signal);
    people = scoreAuthors(results, search);
  } else {
    // No topic text: list who published most in the field there.
    const { group_by } = await get<{ group_by: { key: string; count: number }[] }>("works", { filter, group_by: "authorships.author.id" }, signal);
    people = new Map(group_by.filter((g) => /\/A\d+$/.test(g.key)).map((g) => [g.key, { score: g.count, papers: [], lead: false }]));
  }
  const top = [...people].sort((a, b) => b[1].score - a[1].score).slice(0, 80).map(([id]) => short(id));
  if (!top.length) return [];
  const { results } = await get<{ results: Author[] }>("authors", { filter: `id:${top.join("|")}`, per_page: "80", select: "id,display_name,orcid,works_count,summary_stats,last_known_institutions,topics" }, signal);
  return rankMatches(people, results, search);
}

/** The part of the address all departments share: lunduniversity.lu.se gives lu.se, www.ox.ac.uk gives ox.ac.uk. */
function domain(host: string) {
  const parts = host.split(".");
  return parts.slice(/^(ac|edu|co|com|gov|org|net)$/.test(parts.at(-2) ?? "") ? -3 : -2).join(".");
}

/** A web search for the person's own page at the university, where the official email address is kept up to date. */
export function emailSearch(name: string, university: string, website?: string) {
  const site = website && domain(new URL(website).hostname);
  return `https://www.google.com/search?${new URLSearchParams({ q: `"${name}" email ${site ? `site:${site}` : university}` })}`;
}
