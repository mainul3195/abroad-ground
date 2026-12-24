# Abroad Ground

A website for finding study-abroad funding. Visitors pick a nationality and one or more destinations, on a 3D globe or in a list, and see scholarships, costs, visa facts, universities and student experiences. Every fact links to its source.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # http://localhost:3210
```

## Publish it

The build writes a fully static site to `out/`, so any static host works. Pushing to `main` runs the checks, then builds and publishes to GitHub Pages (`.github/workflows/deploy.yml`). `BASE_PATH` holds the subfolder the site is served from. Leave it empty for a custom domain or a host that serves from the root.

## Check it

```bash
npm test                          # matching, places, calendar and currency tests
npm run typecheck && npm run lint
npm run validate                  # every knowledge file against src/lib/schema.ts
npm run coverage                  # what is recorded for the main destinations
python3 -I scripts/links.py       # finds dead source links (about a minute)
```

## Where things are

| Path | Contents |
| --- | --- |
| `knowledge/countries` | Costs, visa facts and known gaps, one file per country |
| `knowledge/opportunities` | Scholarships, grouped by host country |
| `knowledge/universities` | University directory, built by `scripts/universities.py` |
| `knowledge/rankings.json` | World positions of the listed universities in four rankings, with each publisher's credit line |
| `knowledge/comments` | Student experiences, summarised in our own words with links |
| `knowledge/guide` | Application advice, based on a higher-study guide that is not included in this repository |
| `knowledge/rates.json` | Exchange rates from exchangerate-api.com, with their date |
| `DESIGN.md` | Look, motion rules and how the scroll scene works |
| `src/components/home` | Homepage sections, including the 3D suitcase |
| `src/lib/match.ts` | Decides who can apply |
| `public/map` | Country shapes, built by `npm run map` |

## Update the data

1. Edit or add a JSON file in `knowledge/`. Use an official page where you can, mark anything else `"kind": "secondary"`, and set `checked` to today.
2. If you cannot confirm something, leave it out and name it in `gaps`. Do not guess.
3. Set eligibility `mode` to `open`, `listed`, or `check`. Use `check` when you have not seen the full country list. The site then says "Check first" instead of "Open to you".
4. Run `npm run validate`, then `npm run build`.

Scholarship dates change every year. Review them at least every three months.

## Known gaps

- This is a selection, not every scholarship in the world. Many countries have no entry yet.
- Some records rest on secondary sources. Their pages carry a warning.
- Matching uses nationality only, not age, grades, residence or language.
- Many student experiences come from university or scholarship websites, so they lean positive. Reddit is not included, because the browser tool used for research cannot open it.
- Rankings cover only the universities in the directory. A blank means we found no match, not that the university is unranked.
- Ranking data belongs to its publishers. QS allows its data to be shown with its notice, for non-commercial use only. THE does not allow copying, so the site shows THE's own page in a frame. Leiden is public domain. Update `rankings.json` by hand each year.
- Saved items stay in one browser. There are no accounts.
