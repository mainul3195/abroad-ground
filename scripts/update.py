"""Works through every source link in knowledge/ and reports what changed since last time.

  npm run update                 check the links that are due, most urgent first (about a minute)
  npm run update -- --limit 300  check more in one go
  npm run update -- --only ID    check one award, country code or university now
  npm run update -- --list       show the to-do list without checking anything
  npm run update -- --done ID    take a record off the list: you read its changed pages and it is right

The ledger is knowledge/updates.json. Links are read from the data files, so a new record joins by itself
("npm run validate" also adds it). For each page we keep the last check date and the future dates and
amounts it showed, never its text. A changed page stays on the to-do list until you correct the record and
set the "checked" date of its source to today, or until you run --done.
"""
import argparse, concurrent.futures as cf, datetime as dt, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from fetch import page

ROOT = pathlib.Path(__file__).resolve().parent.parent / "knowledge"
LEDGER = ROOT / "updates.json"
TODAY = dt.date.today()
# Days between checks. "soon" is an award whose deadline has passed or is less than 60 days away.
EVERY = {"soon": 14, "opportunity": 60, "country": 90, "tuition": 180, "ranking": 180, "comment": 365, "homepage": 365}
ORDER = list(EVERY)

def day(s): return dt.date.fromisoformat(s)

def collect():
    """url -> the records that rely on it, the most urgent kind, and when a person last read it for the oldest of them."""
    links = {}
    def add(url, kind, owner, checked):
        l = links.setdefault(url, {"kind": kind, "for": [], "read": checked})
        if ORDER.index(kind) < ORDER.index(l["kind"]): l["kind"] = kind
        if owner not in l["for"]: l["for"].append(owner)
        l["read"] = min(l["read"], checked)
    def records(folder):
        for f in sorted((ROOT / folder).glob("*.json")):
            data = json.loads(f.read_text())
            yield from data if isinstance(data, list) else [data]
    for o in records("opportunities"):
        date = o["deadline"].get("date")
        soon = o.get("status", "active") == "active" and date and day(date) < TODAY + dt.timedelta(60)
        for s in o["sources"]: add(s["url"], "soon" if soon else "opportunity", o["id"], s["checked"])
    for c in records("countries"):
        for s in c["sources"]: add(s["url"], "country", c["code"], s["checked"])
    for u in records("universities"):
        for s in u["sources"]:
            # All US fees come from one yearly release, so they are one thing to check (scripts/us_tuition.py renews them).
            url = "https://collegescorecard.ed.gov/data/" if "collegescorecard" in s["url"] else s["url"]
            add(url, "homepage" if url == u["url"] else "tuition", u["id"], s["checked"])
    for c in records("comments"): add(c["source"]["url"], "comment", c["id"], c["source"]["checked"])
    for g in json.loads((ROOT / "guide" / "no-ielts.json").read_text())["rules"]:
        for s in g["sources"]: add(s["url"], "opportunity", "guide-" + g["id"], s["checked"])
    for v in json.loads((ROOT / "scenes.json").read_text())["special"]:
        add(v["source"]["url"], "homepage", "scene-" + v["scene"], v["source"]["checked"])
    r = json.loads((ROOT / "rankings.json").read_text())
    for s in r["sources"]: add(s["url"], "ranking", "ranking-" + s["id"], r["checked"])
    return links

MONTHS = {m: i + 1 for i, m in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split())}
MON = r"(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?"
MONEY = r"(?:US\$|A\$|C\$|NZ\$|HK\$|S\$|[€£$¥₩₹₺]|\b(?:USD|EUR|GBP|AUD|CAD|NZD|HKD|SGD|CHF|SEK|NOK|DKK|JPY|CNY|RMB|KRW|INR|MYR|RM|TRY|TL|PLN|CZK|HUF|ZAR|AED|SAR|TWD|NT\$)\b)"
NUMBER = r"\d{1,3}(?:[,. ’']\d{3})+|\d{3,}"

def facts(text):
    """Future dates and money amounts, written one way so the same fact always looks the same."""
    out = set()
    def date(y, m, d):
        try: when = dt.date(int(y), int(m), int(d))
        except ValueError: return
        if when >= TODAY: out.add(when.isoformat())
    for d, m, y in re.findall(rf"\b(\d{{1,2}})(?:st|nd|rd|th)?(?: of)? {MON},? (20\d\d)\b", text, re.I): date(y, MONTHS[m.lower()], d)
    for m, d, y in re.findall(rf"\b{MON} (\d{{1,2}})(?:st|nd|rd|th)?,? (20\d\d)\b", text, re.I): date(y, MONTHS[m.lower()], d)
    for y, m, d in re.findall(r"\b(20\d\d)-(\d\d)-(\d\d)\b", text): date(y, m, d)
    for d, m, y in re.findall(r"\b(\d{1,2})\.(\d{1,2})\.(20\d\d)\b", text): date(y, m, d)
    for a, b in re.findall(rf"{MONEY}\s?({NUMBER})|({NUMBER})\s?{MONEY}", text): out.add("amount " + re.sub(r"\D", "", a or b))
    return sorted(out)[:120]

def save(ledger): LEDGER.write_text(json.dumps(dict(sorted(ledger.items())), ensure_ascii=False, indent=1) + "\n")

def clear(row):
    for key in ("changed", "new", "readBefore"): row.pop(key, None)

def sync(ledger, links):
    for url in [u for u in ledger if u not in links]: del ledger[url]
    for url, l in links.items():
        row = ledger.setdefault(url, {"last": None})
        row["kind"], row["for"] = l["kind"], l["for"]
        # Someone read the page again after we saw the change, so the record is up to date.
        # A record already read on the day of the change says nothing, so it needs a newer date or --done.
        if row.get("changed") and l["read"] >= row["changed"] and l["read"] != row.get("readBefore"): clear(row)
    save(ledger)

def check(url, row, read):
    text = page(url, fresh=True)
    before, row["last"] = row.get("facts"), TODAY.isoformat()
    if text.startswith("!!") or len(text) < 200 and row["kind"] != "homepage":
        gone = re.search(r"\b(404|410)\b", text[:60])
        row["state"] = "gone" if gone else "by hand"
        return
    row["state"] = "read"
    if row["kind"] in ("homepage", "comment", "ranking"): return  # news and long tables would report a change every time
    now = facts(text)
    row["facts"] = now
    if before is not None and (new := [f for f in now if f not in before]):
        row["readBefore"] = read
        row["changed"], row["new"] = TODAY.isoformat(), sorted(set(new) | set(row.get("new", [])))[:20]

def due(row): return not row["last"] or (TODAY - day(row["last"])).days >= EVERY[row["kind"]]

def report(ledger, links):
    def show(title, rows, extra=lambda r: ""):
        if rows: print(f"\n{title} ({len(rows)})")
        for url, r in rows[:40]: print(f"  {', '.join(r['for'][:4])}{' and more' if len(r['for']) > 4 else ''}\n    {url}{extra(r)}")
        if len(rows) > 40: print(f"  and {len(rows) - 40} more, see knowledge/updates.json")
    rows = sorted(ledger.items(), key=lambda x: (ORDER.index(x[1]["kind"]), x[0]))
    old = lambda u, r: (TODAY - day(links[u]["read"])).days >= EVERY[r["kind"]]
    show("Changed: read the page, then correct the record", [x for x in rows if x[1].get("changed")], lambda r: "\n    new: " + ", ".join(r["new"]))
    show("Page not found: look for the new address", [x for x in rows if x[1].get("state") == "gone"])
    show("Cannot be read by script: open these yourself", [x for x in rows if x[1].get("state") == "by hand" and old(*x)])
    show("New editions to copy by hand", [x for x in rows if x[1]["kind"] == "ranking" and old(*x)])
    left = sum(due(r) for r in ledger.values())
    print(f"\n{len(ledger)} links. {len(ledger) - left} up to date, {left} still due." + (" Run it again to continue." if left else ""))

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--limit", type=int, default=150); ap.add_argument("--only"); ap.add_argument("--done"); ap.add_argument("--list", action="store_true"); ap.add_argument("--sync", action="store_true")
    a = ap.parse_args()
    ledger, links = json.loads(LEDGER.read_text()) if LEDGER.exists() else {}, collect()
    sync(ledger, links)
    if a.sync: sys.exit()
    if a.done:
        rows = [r for r in ledger.values() if a.done in r["for"] and r.get("changed")]
        for r in rows: clear(r)
        save(ledger)
        sys.exit(print(f"{a.done}: {len(rows)} taken off the list." if rows else f"{a.done}: nothing on the list has this ID."))
    if not a.list:
        todo = [(u, r) for u, r in ledger.items() if (a.only in r["for"] if a.only else due(r))]
        todo.sort(key=lambda x: (ORDER.index(x[1]["kind"]), x[1]["last"] or ""))
        with cf.ThreadPoolExecutor(20) as pool:
            jobs = {pool.submit(check, u, r, links[u]["read"]): u for u, r in todo[:a.limit]}
            for n, job in enumerate(cf.as_completed(jobs), 1):
                if job.exception(): print("could not check", jobs[job], job.exception())
                if n % 25 == 0: save(ledger); print(f"{n} of {len(jobs)} checked", flush=True)
        save(ledger)
    report(ledger, links)
