/**
 * Tells Bing and the other IndexNow search engines which pages are new or changed.
 *
 *   node scripts/indexnow.mjs before.xml   pages whose date differs from an earlier sitemap
 *   node scripts/indexnow.mjs --all        every page in the sitemap
 *
 * Reads the live site, so run it after publishing. The key is public by design: it only proves that we own the site.
 */
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const HOST = "abroadground.com";
export const KEY = "3156c56ee6a09359060ec6362f419292";

export const pages = (xml) => new Map([...xml.matchAll(/<loc>([^<]+)<\/loc>\s*(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map((m) => [m[1], m[2] ?? ""]));
export const changed = (before, now) => [...now].filter(([url, day]) => before.get(url) !== day).map(([url]) => url);

async function main(arg) {
  if (!arg) throw new Error("Give an earlier sitemap file, or --all.");
  if (arg !== "--all" && !existsSync(arg)) return console.log("No earlier sitemap, so nothing was sent.");
  const live = await fetch(`https://${HOST}/sitemap.xml?t=${Date.now()}`);
  if (!live.ok) throw new Error(`Sitemap: ${live.status}`);
  const urlList = changed(arg === "--all" ? new Map() : pages(readFileSync(arg, "utf8")), pages(await live.text()));
  if (!urlList.length) return console.log("No page is new or changed.");
  const answer = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
  });
  if (!answer.ok) throw new Error(`IndexNow: ${answer.status} ${await answer.text()}`);
  console.log(`Sent ${urlList.length} pages. Answer ${answer.status}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv[2]);
