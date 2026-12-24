"""Print cached page text from the first line matching START, for N lines. Args: URL START N"""
import hashlib, pathlib, re, sys
url, start, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
f = pathlib.Path(__file__).resolve().parent.parent / ".cache/pages" / (hashlib.sha1(url.encode()).hexdigest() + ".txt")
lines = f.read_text().splitlines()
hits = [i for i, l in enumerate(lines) if re.search(start, l)]
print(f"## {url}\n" + (" / ".join(lines[hits[0]:hits[0] + n]) if hits else "NO MATCH"))
