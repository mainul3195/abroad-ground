"""Downloads 25 years of daily weather for every university city. Slow, so it is only needed for new cities.

    python3 -I scripts/climate_fetch.py CACHE_DIR

Sources: city positions from OpenAlex, height from Open-Meteo, daily weather from NASA POWER.
One file per city lands in CACHE_DIR. Files that exist are kept, so a stopped run can go on.
scripts/climate_build.py turns them into knowledge/climate.json.
"""
import gzip
import json
import re
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PARAMETERS = "T2M,T2M_MAX,T2M_MIN,PRECTOTCORR,CLOUD_AMT,RH2M,WS10M"
YEARS = (2001, 2025)
# OpenAlex puts these in a neighbouring city.
FIXED = {
    "TH/Nakhon Pathom": (13.79, 100.32),
    "RW/Kigali": (-1.95, 30.06),
    "SA/Thuwal": (22.31, 39.10),
    "EG/New Cairo": (30.02, 31.50),
    "HK/Hong Kong": (22.28, 114.17),
    "AU/Melbourne": (-37.81, 144.96),
}


def get(url, tries=4):
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=120) as answer:
                return json.load(answer)
        except Exception:
            if attempt == tries - 1:
                raise
            time.sleep(5 * (attempt + 1))


def positions():
    universities = json.loads((ROOT / "knowledge/universities/all.json").read_text())
    ids = [u["openalex"] for u in universities if u.get("openalex")]
    geo = {}
    for i in range(0, len(ids), 50):
        page = get("https://api.openalex.org/institutions?per-page=50&select=id,geo&filter=openalex:" + "|".join(ids[i : i + 50]))
        geo.update({x["id"].split("/")[-1]: x["geo"] for x in page["results"]})
    cities = {}
    for u in universities:
        key = f"{u['country']}/{u['city']}"
        if key in FIXED:
            cities[key] = FIXED[key]
        elif u.get("openalex") in geo:
            g = geo[u["openalex"]]
            cities.setdefault(key, (round(g["latitude"], 2), round(g["longitude"], 2)))
        else:
            print("No position:", key)
    return cities


def heights(cities):
    keys, out = list(cities), {}
    for i in range(0, len(keys), 100):
        part = keys[i : i + 100]
        lat = ",".join(str(cities[k][0]) for k in part)
        lon = ",".join(str(cities[k][1]) for k in part)
        found = get(f"https://api.open-meteo.com/v1/elevation?latitude={lat}&longitude={lon}")["elevation"]
        out.update(zip(part, found))
    return out


def main(cache):
    cache.mkdir(parents=True, exist_ok=True)
    cities = positions()
    height = heights(cities)

    def fetch(key):
        lat, lon = cities[key]
        file = cache / (re.sub(r"\W+", "-", key).strip("-") + ".json.gz")
        if file.exists():
            return
        data = get(
            "https://power.larc.nasa.gov/api/temporal/daily/point?community=AG&format=JSON"
            f"&parameters={PARAMETERS}&latitude={lat}&longitude={lon}&start={YEARS[0]}0101&end={YEARS[1]}1231"
        )
        record = {
            "key": key, "lat": lat, "lon": lon, "height": height[key],
            "gridHeight": data["geometry"]["coordinates"][2], "days": data["properties"]["parameter"],
        }
        with gzip.open(file, "wt") as out:
            json.dump(record, out)

    # NASA asks for few requests at a time.
    with ThreadPoolExecutor(4) as pool:
        for key, job in [(k, pool.submit(fetch, k)) for k in cities]:
            try:
                job.result()
            except Exception as error:
                print("Failed:", key, error)
    print(len(cities), "cities,", len(list(cache.glob("*.gz"))), "files")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
