"""Refresh tuition for the US universities from the College Scorecard, the US government's own data.

  python3 -I scripts/us_tuition.py

One request covers all of them. The figure is the listed yearly tuition and fees for students from outside
the state, which is what students from abroad pay. A new US university needs its College Scorecard number below:
it is in the address of its page on collegescorecard.ed.gov.
"""
import datetime, json, os, pathlib, urllib.parse, urllib.request
IDS = {
    "massachusetts-institute-of-technology": 166683, "stanford-university": 243744, "university-of-california-berkeley": 110635,
    "university-of-michigan": 170976, "georgia-institute-of-technology": 139755, "arizona-state-university": 104151,
    "harvard-university": 166027, "yale-university": 130794, "princeton-university": 186131, "columbia-university": 190150,
    "university-of-notre-dame": 152080, "brown-university": 217156, "washington-and-lee-university": 234207, "duke-university": 198419,
    "bowdoin-college": 161004, "amherst-college": 164465, "clark-university": 165334, "berea-college": 156295,
    "carnegie-mellon-university": 211440, "university-of-illinois-urbana-champaign": 145637, "university-of-texas-at-austin": 228778,
    "university-of-washington": 236948, "purdue-university": 243780, "california-institute-of-technology": 110404,
    "university-of-pennsylvania": 215062, "cornell-university": 190415, "johns-hopkins-university": 162928, "university-of-chicago": 144050,
    "northwestern-university": 147767, "university-of-california-los-angeles": 110662, "university-of-california-san-diego": 110680,
    "new-york-university": 193900, "pennsylvania-state-university": 214777, "boston-university": 164988,
    "university-of-wisconsin-madison": 240444, "university-of-north-carolina-at-chapel-hill": 199120,
    "washington-university-in-st-louis": 179867, "university-of-minnesota-twin-cities": 174066, "university-of-southern-california": 123961,
    "university-of-california-davis": 110644, "university-of-maryland-college-park": 163286, "university-of-colorado-boulder": 126614,
    "ohio-state-university": 204796, "vanderbilt-university": 221999, "dartmouth-college": 182670, "rice-university": 227757,
}
path = pathlib.Path(__file__).resolve().parent.parent / "knowledge/universities/all.json"
universities = json.loads(path.read_text())
field = "latest.cost.tuition.out_of_state"
query = {"api_key": os.environ.get("SCORECARD_KEY", "DEMO_KEY"), "id": ",".join(map(str, IDS.values())), "fields": f"id,school.name,{field}", "per_page": 100}
with urllib.request.urlopen("https://api.data.gov/ed/collegescorecard/v1/schools?" + urllib.parse.urlencode(query), timeout=40) as r:
    found = {s["id"]: s for s in json.load(r)["results"]}
today, done = datetime.date.today().isoformat(), 0
for u in universities:
    if u["country"] != "US": continue
    school = found.get(IDS.get(u["id"]))
    if not school or not school[field]:
        print("no figure:", u["id"])
        continue
    if (old := u.get("tuition", {}).get("min")) not in (None, school[field]): print(u["id"], old, "is now", school[field])
    note = "Bachelor's. Berea's no-tuition promise covers this for admitted students" if u["id"] == "berea-college" else "Bachelor's, listed tuition and fees before any aid"
    u["tuition"] = {"min": school[field], "currency": "USD", "per": "year", "note": note}
    page = f"https://collegescorecard.ed.gov/school/?{school['id']}"
    u["sources"] = [s for s in u["sources"] if "collegescorecard" not in s["url"]] + [dict(url=page, title="College Scorecard, US Department of Education", kind="official", checked=today)]
    done += 1
path.write_text(json.dumps(universities, ensure_ascii=False, indent=2) + "\n")
print(done, "US universities updated")
