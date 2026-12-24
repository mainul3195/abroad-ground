"""Fetch public pages as text, honouring robots.txt, one request per host at a time.

Usage: python3 -I scripts/fetch.py [--grep REGEX] [--max N] URL...
Text is cached in .cache/pages. With --grep, prints only matching lines plus context.
"""
import argparse, concurrent.futures as cf, hashlib, pathlib, re, subprocess, threading, time
import urllib.error, urllib.request, urllib.robotparser
from html.parser import HTMLParser
from urllib.parse import urlsplit

UA = "Mozilla/5.0 (compatible; study-info-reader/1.0)"
CACHE = pathlib.Path(__file__).resolve().parent.parent / ".cache" / "pages"
CACHE.mkdir(parents=True, exist_ok=True)
locks, robots, guard = {}, {}, threading.Lock()

class Text(HTMLParser):
    SKIP = {"script", "style", "noscript", "svg", "nav", "footer", "form"}
    BLOCK = {"p", "div", "li", "br", "tr", "h1", "h2", "h3", "h4", "h5", "section", "dt", "dd"}
    def __init__(self):
        super().__init__(); self.out, self.depth = [], 0
    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP: self.depth += 1
        if tag in self.BLOCK: self.out.append("\n")
        if tag in {"td", "th"}: self.out.append(" | ")
    def handle_endtag(self, tag):
        if tag in self.SKIP and self.depth: self.depth -= 1
    def handle_data(self, data):
        if not self.depth: self.out.append(data)

def get(url, limit=15_000_000):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en"})
    with urllib.request.urlopen(req, timeout=10) as r:
        return r.read(limit), r.headers.get_content_type(), r.headers.get_content_charset() or "utf-8"

def allowed(url):
    p = urlsplit(url); root = f"{p.scheme}://{p.netloc}"
    if root not in robots:
        rp = urllib.robotparser.RobotFileParser()
        try: rp.parse(get(root + "/robots.txt", 500_000)[0].decode("utf-8", "replace").splitlines())
        except urllib.error.HTTPError as e:
            rp.disallow_all = e.code in (401, 403); rp.allow_all = not rp.disallow_all
        except Exception: rp.allow_all = True
        robots[root] = rp
    return robots[root].can_fetch(UA, url)

def page(url, fresh=False):
    f = CACHE / (hashlib.sha1(url.encode()).hexdigest() + ".txt")
    if f.exists() and not fresh: return f.read_text()
    with guard: lock = locks.setdefault(urlsplit(url).netloc, threading.Lock())
    with lock:
        try:
            if not allowed(url): return "!! blocked by robots.txt"
            body, kind, charset = get(url); time.sleep(1)
        except Exception as e: return f"!! {type(e).__name__}: {e}"
    if kind == "application/pdf" or body[:4] == b"%PDF":
        text = subprocess.run(["pdftotext", "-layout", "-", "-"], input=body, capture_output=True, timeout=40).stdout.decode("utf-8", "replace")
    else:
        t = Text(); t.feed(body.decode(charset, "replace")); text = "".join(t.out)
    text = "\n".join(l for l in (re.sub(r"\s+", " ", x).strip() for x in text.splitlines()) if l)
    f.write_text(text)
    return text

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--grep"); ap.add_argument("--max", type=int, default=3500); ap.add_argument("urls", nargs="+")
    a = ap.parse_args()
    with cf.ThreadPoolExecutor(16) as ex:
        for url, text in zip(a.urls, ex.map(page, a.urls)):
            if a.grep and not text.startswith("!!"):
                lines, keep = text.splitlines(), set()
                for i, l in enumerate(lines):
                    if re.search(a.grep, l, re.I): keep.update(range(max(0, i - 1), min(len(lines), i + 3)))
                text = "\n".join(lines[i] for i in sorted(keep))
            print(f"\n##### {url} [{len(text)} chars]\n{text[:a.max]}")
