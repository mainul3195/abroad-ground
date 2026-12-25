"""Turns the daily records from climate_fetch.py into monthly averages in knowledge/climate.json.

    python3 -I scripts/climate_build.py CACHE_DIR

Checked on 25 December 2026 against the World Meteorological Organization averages for 183 of the 285 cities:
the monthly mean temperature is off by 1.0 degree on average, and rainy days by 2 with no lean to either side.
"""
import gzip
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LENGTH = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
# Degrees per metre. The weather grid is coarse, so its ground can be higher or lower than the city.
LAPSE = 0.0055
# The model counts drizzle that gauges miss. From 2 mm it finds as many rainy days as the gauges do.
WET = 2.0
# Mountains or cold sea share a grid cell with these cities, so highs and lows come from the WMO instead.
WMO = {
    "CA/Edmonton": ([-8.0, -4.7, 1.0, 10.7, 17.4, 20.5, 22.2, 21.7, 16.9, 10.9, -0.4, -5.9],
        [-19.1, -16.3, -9.9, -2.2, 3.4, 7.7, 9.5, 8.3, 3.3, -2.4, -11.0, -16.7]),
    "OM/Muscat": ([25.1, 26.4, 29.5, 34.7, 39.6, 40.0, 38.0, 35.6, 35.6, 34.6, 30.3, 26.8],
        [16.7, 17.8, 20.3, 24.2, 28.7, 30.3, 30.1, 28.2, 26.8, 24.2, 20.8, 18.3]),
    "KE/Nairobi": ([24.5, 25.6, 25.6, 24.1, 22.6, 21.5, 20.6, 21.4, 23.7, 24.7, 23.1, 23.4],
        [11.5, 11.6, 13.1, 14.0, 13.2, 11.0, 10.1, 10.2, 10.5, 12.5, 13.1, 12.6]),
    "MX/Monterrey": ([20.8, 23.6, 27.7, 30.2, 32.2, 33.5, 34.2, 34.1, 31.2, 27.2, 24.4, 21.5],
        [8.0, 10.0, 14.2, 17.3, 20.3, 22.0, 22.0, 22.1, 20.7, 17.1, 13.0, 9.0]),
    "CL/Santiago": ([30.1, 29.5, 27.4, 23.1, 18.5, 15.7, 15.3, 17.1, 19.4, 22.9, 26.1, 28.8],
        [13.3, 12.8, 11.4, 8.6, 6.4, 5.0, 3.9, 5.1, 6.8, 8.6, 10.3, 12.2]),
    "PE/Lima": ([25.8, 26.5, 26.0, 24.3, 21.7, 19.7, 18.7, 18.4, 18.7, 19.9, 21.9, 23.9],
        [19.1, 19.4, 19.2, 17.6, 16.1, 15.3, 15.0, 14.6, 14.6, 15.2, 16.4, 17.7]),
    "KZ/Astana": ([-12.6, -11.3, -5.0, 9.3, 19.6, 25.3, 27.0, 24.3, 18.6, 8.5, -3.0, -9.7],
        [-22.0, -21.8, -15.6, -2.4, 5.8, 11.2, 13.4, 10.9, 5.1, -2.1, -11.2, -18.9]),
    "ZA/Durban": ([27.8, 28.0, 27.7, 26.1, 24.5, 23.0, 22.6, 22.8, 23.3, 24.0, 25.2, 26.9],
        [21.1, 21.1, 20.2, 17.4, 13.8, 10.6, 10.5, 12.5, 15.3, 16.8, 18.3, 20.0]),
    "EC/Quito": ([21.2, 21.0, 20.8, 20.9, 21.0, 21.1, 21.5, 22.2, 22.3, 21.8, 21.3, 21.3],
        [9.8, 10.1, 10.1, 10.2, 10.1, 9.8, 9.4, 9.6, 9.4, 9.5, 9.6, 9.7]),
    "KG/Bishkek": ([19.2, 20.2, 29.4, 33.0, 35.6, 40.9, 42.8, 40.5, 37.9, 34.2, 27.9, 22.1],
        [-25.0, -23.2, -19.2, -7.5, -4.0, 4.2, 9.9, 3.8, 0.1, -11.2, -23.3, -27.1]),
}


def average(values):
    return sum(values) / len(values)


def build(file):
    with gzip.open(file, "rt") as source:
        city = json.load(source)
    days, lift = city["days"], (city["gridHeight"] - city["height"]) * LAPSE
    months = [[] for _ in range(12)]
    for day, mean in days["T2M"].items():
        row = [mean, *(days[name][day] for name in ("T2M_MAX", "T2M_MIN", "PRECTOTCORR", "CLOUD_AMT", "RH2M", "WS10M"))]
        if min(row) > -900:
            months[int(day[4:6]) - 1].append(row)
    out = {"lat": city["lat"], "lon": city["lon"], "height": round(city["height"])}
    columns = {name: [] for name in ("hi", "lo", "rain", "wet", "snow", "cloud", "humid", "wind")}
    for i, rows in enumerate(months):
        high = average([r[1] for r in rows]) + lift
        low = average([r[2] for r in rows]) + lift
        shift = lift
        if city["key"] in WMO:
            official = [part[i] for part in WMO[city["key"]]]
            shift += (sum(official) - high - low) / 2
            high, low = official
        share = LENGTH[i] / len(rows)
        columns["hi"].append(round(high))
        columns["lo"].append(round(low))
        columns["rain"].append(round(sum(r[3] for r in rows) * share))
        columns["wet"].append(round(sum(r[3] >= WET for r in rows) * share))
        columns["snow"].append(round(sum(r[3] >= 1 and r[0] + shift <= 0.5 for r in rows) * share))
        columns["cloud"].append(round(average([r[4] for r in rows])))
        columns["humid"].append(round(average([r[5] for r in rows])))
        columns["wind"].append(round(average([r[6] for r in rows]) * 3.6))
    return city["key"], {**out, **columns, **({"wmo": True} if city["key"] in WMO else {})}


def main(cache):
    with ProcessPoolExecutor(6) as pool:
        cities = dict(pool.map(build, sorted(cache.glob("*.json.gz"))))
    rows = ",\n".join(f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(cities[k])}" for k in sorted(cities))
    (ROOT / "knowledge/climate.json").write_text("{\n" + rows + "\n}\n")
    print(len(cities), "cities")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
