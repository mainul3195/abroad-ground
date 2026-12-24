"""Checks every source and official link in knowledge/. Needs about a minute. Prints links that look broken."""
import collections, concurrent.futures as cf, json, pathlib, subprocess, urllib.parse
root = pathlib.Path(__file__).parent.parent / "knowledge"
links = collections.defaultdict(set)
def walk(value, where):
    if isinstance(value, dict):
        for key, v in value.items():
            if key in ("url", "portal") and isinstance(v, str): links[v].add(where)
            else: walk(v, where)
    elif isinstance(value, list):
        for v in value: walk(v, v.get("id", where) if isinstance(v, dict) else where)
for f in root.rglob("*.json"):
    if f.parent.name != "universities": walk(json.loads(f.read_text()), f.stem)
by_host = collections.defaultdict(list)
for u in links: by_host[urllib.parse.urlsplit(u).netloc].append(u)
def check(urls):  # One request at a time per site.
    out = []
    for u in urls:
        r = subprocess.run(["curl", "-sSL", "-m", "8", "-o", "/dev/null", "-w", "%{http_code}", "-A", "Mozilla/5.0 (link check)", u], capture_output=True, text=True)
        out.append((r.stdout.strip()[-3:], u))
    return out
with cf.ThreadPoolExecutor(24) as pool: results = [r for rows in pool.map(check, by_host.values()) for r in rows]
tally = collections.Counter(c for c, _ in results)
print(len(results), "links;", dict(tally))
for code, u in sorted(results):
    if code in ("404", "410") or code.startswith("5"): print("BROKEN", code, u, sorted(links[u]))
    elif code == "000": print("NO ANSWER", u)
