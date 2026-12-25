# Abroad Ground

A website for finding study-abroad funding. Visitors pick a nationality and one or more destinations, on a 3D globe or in a list, and see scholarships, costs, visa facts, universities and student experiences. Every fact links to its source.

## Support it

The site is free, has no adverts and nobody pays to be listed. If it or this code helped you, you can [leave a tip on SupportKori](https://www.supportkori.com/ammelid). bKash, Nagad and cards work.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # http://localhost:3210
```

## Publish it

The build writes a fully static site to `out/`, so any static host works. Pushing to `main` runs the checks, then builds and publishes to Cloudflare (`.github/workflows/deploy.yml`, `wrangler.jsonc`, `public/_headers`). It needs the `CLOUDFLARE_API_TOKEN` secret. The live site is https://abroadground.com. In Cloudflare, that name and `www` are proxied DNS records, a redirect rule sends `www` to the bare name, and "Always Use HTTPS" is on. Set `BASE_PATH` only for a host that serves the site from a subfolder.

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
| `knowledge/updates.json` | Update ledger: every source link, when it was last checked and what changed. Fills itself |
| `knowledge/rankings.json` | World positions of the listed universities in four rankings, with each publisher's credit line |
| `knowledge/climate.json` | Average year in each university city, built by `scripts/climate_fetch.py` and `scripts/climate_build.py` from NASA POWER |
| `knowledge/scenes.json` | Land around each city, and famous sights such as cherry blossom, each with its source |
| `knowledge/comments` | Student experiences, summarised in our own words with links |
| `knowledge/guide` | Application advice, based on a higher-study guide that is not included in this repository |
| `knowledge/rates.json` | Exchange rates from exchangerate-api.com, with their date |
| `DESIGN.md` | Look, motion rules and how the scroll scene works |
| `src/components/home` | Homepage sections, including the 3D suitcase |
| `src/lib/match.ts` | Decides who can apply |
| `public/map` | Country shapes, built by `npm run map` |


## Professor search

`/professors` searches [OpenAlex](https://openalex.org) from the visitor's browser (`src/lib/professors.ts`), so there is no list of people to store or refresh. Each university carries its OpenAlex number in `openalex`. Without a key, OpenAlex gives each internet connection $0.10 of searches a day, which is about 90 searches. No email addresses are stored: "Find official email" opens a web search limited to the university's own site.

## Search engines and AI chats

- `src/lib/seo.ts` holds the site address, title and description rules, and structured data. Every page gets a canonical address and the share image `src/app/opengraph-image.png`.
- `sitemap.xml` and `robots.txt` are built from the data. Change dates are the days sources were checked, not the build date.
- A country with no facts, awards or universities of its own is marked `noindex` and left out of the sitemap. It joins by itself once it has data.
- Components that read the address bar go through `src/components/WithSearchParams.tsx`, so their full content is in the HTML. Many AI crawlers do not run JavaScript.

## University pages and scholarship lists

Both are made from the data, so they grow by themselves.

- `/university/<id>/` exists once a university has fees or an active award with its `universityId`. Set `universityId` on every award a university offers.
- `/scholarships/<list>/` comes from `src/lib/lists.ts`: fully funded by level, country and level (three awards or more), and nationality (nine or more awards kept for certain countries). A list that nearly repeats another is skipped, because search engines treat copies as filler.

## Guides

`src/lib/guides.ts` lists the guides, and each has a page in `src/app/guides/<id>/`. The language rules in `knowledge/guide/no-ielts.json` come from official pages and are part of the update check. Change a rule only after reading its source, then set `checked` to that day.

## Award details

`requirements`, `documents` and `steps` hold what the source page says, in our own words. Leave a field out when the source does not cover it. Do not repeat what `eligibility.note` already says. Lists in the browser use `listed` from `src/lib/data.ts`, which leaves these out to keep pages light.

## Support links and the thank-you card

`SUPPORT_URL` in `src/lib/seo.ts` is the SupportKori page behind every "Support this site" link. After a payment, supporters are sent to `/thank-you/`, where they make a card in their own browser (`src/lib/card.ts`); names and photos are never uploaded. The page is unlisted, not protected: a static site cannot check payments. The printable checklist at `/checklist/` is free for everyone.

## Keep the information current

```bash
npm run update                  # checks the source links that are due, most urgent first (about a minute)
npm run update -- --list        # shows the to-do list without checking
npm run update -- --only SE     # checks one country code, award or university now
npm run update -- --done SE     # you read its changed pages and the record is right
python3 -I scripts/us_tuition.py  # renews all US fees in one request
```

Every link in `knowledge/` is in `knowledge/updates.json` with its last check date. New countries, universities and awards join by themselves on `npm run validate` or `npm run update`. Awards with a close deadline are due every 14 days, other awards every 60, countries every 90, fees every 180 and the rest every 180 to 365.

The script reports pages with a new date or amount, pages that are gone, and pages it cannot read. It never edits a record: read the page, correct the record and set `checked` to today, and it leaves the list.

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
- Saved items and tracked applications stay in one browser. There are no accounts. `src/lib/tracker.ts` holds the rules, and a backup file moves them to another device. Opening a backup adds to what is there and removes nothing.

## Support card

`src/components/LandingCard.tsx` shows a small "Smooth landing?" card in the corner. The rules are in `src/lib/landing.ts` and are tested:

- It appears after three opened awards, once the visitor is back at a list, and never on an award page.
- It waits while someone is typing, and it never covers the whole page.
- After it has been shown it stays quiet for 30 days. After a tap on any support link it never returns.
- The counts stay in the visitor's browser. Nothing is sent to us.
- Button text is cheerful. Do not add guilt lines, and always keep the close button.

## Phones and links between pages

- Below 64rem the header shows "Find" and a "Menu" button (`src/components/Nav.tsx`). Add new sections to `LINKS` or `MORE` there.
- Below 64rem the homepage starts with `src/components/home/Intro.tsx`: search, next deadlines, then countries. The packing story comes after that and starts at its second stop. `public/suitcase.webp` is a picture of our own 3D case.
- `RelatedGuides` links awards, universities and countries to the guides that fit them. `after()` in `src/lib/lists.ts` picks neighbours in turn, so every page gets links.

## Short answers

`src/lib/answers.ts` writes the paragraph at the top of award, country, university and list pages from the checked data. Search engines and AI chats quote it alone, so each sentence must be true by itself. Never type an answer by hand: change the data instead. Tests check that an estimated or past date is never called the deadline.

## Help requests

`/help` turns the answers into an email that the visitor sends from their own account. Nothing is stored or sent by the site, so there is no personal data to protect here. The address is `CONTACT` in `src/lib/seo.ts`. It forwards to the owner through the registrar.

## Telling Bing about changes

After each release the workflow runs `scripts/indexnow.mjs`, which sends new pages and pages with a new date in the sitemap to IndexNow. Bing and some others use it; Google does not. A failure there never stops a release. Run `node scripts/indexnow.mjs --all` only after a change to every page. The key file in `public/` is public by design.

## Share pictures, deadlines and the nightly build

- `src/lib/share-image.tsx` paints one picture per award, country, list, university, guide and month. They are served from `/share/<name>.png`. Pages point to theirs with `sharePicture()`.
- `src/lib/deadlines.ts` groups awards by month. A month keeps its address every year, and stays out of search results while it has fewer than five awards.
- The workflow also runs every night, so passed deadlines move down without anyone touching the site. GitHub pauses this after 60 days without a commit in a public repository.
