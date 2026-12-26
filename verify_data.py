"""Check the offline Monday snapshot against the supplier CSV and driving matrix."""
import csv
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def records(name):
    with (ROOT / name).open(encoding="utf-8-sig", newline="") as stream:
        yield from csv.DictReader(stream)


def snapshot(name, variable):
    raw = (ROOT / name).read_text(encoding="utf-8").strip()
    prefix = "window." + variable + " = "
    assert raw.startswith(prefix)
    return json.loads(raw[len(prefix):].rstrip(";"))


def verify():
    plan = snapshot("route-data.js", "ROAD_PLAN")
    assert snapshot("map-data.js", "ROAD_BASE_MAP")["major"]
    leads = {row["lead_id"]: row for row in plan["leads"]}
    rows = list(records("data.csv"))
    source = {row["lead_id"]: row for row in rows}
    assert len(rows) == len(source) == 105
    assert len(plan["leads"]) == len(leads) == 100
    assert sum(bool(row["intervals"]) for row in leads.values()) == plan["eligible_count"]
    for key, lead in leads.items():
        assert source[key]["name"] == lead["name"]
        for axis in ("latitude", "longitude"):
            assert math.isclose(float(source[key][axis]), lead[axis], abs_tol=1e-6)
    matrix = {}
    for entry in records("driving-matrix.csv"):
        a, b = entry["origin_id"], entry["destination_id"]
        assert a in leads and b in leads and (a, b) not in matrix
        values = float(entry["drive_distance_m"]), float(entry["drive_duration_s"])
        assert all(math.isfinite(v) and v >= 0 for v in values)
        if a == b:
            assert values == (0, 0)
        matrix[a, b] = values
    assert len(matrix) == len(leads) ** 2
    depot = plan["depot"]["lead_id"]
    last, clock = depot, 9 * 3600
    visited = set()
    for leg in plan["schedule"]:
        key = leg["lead_id"]
        assert math.isclose(clock, leg["depart"])
        assert math.isclose(clock + leg["drive_seconds"], leg["arrive"])
        assert math.isclose(leg["start"] - leg["arrive"], leg["wait"])
        assert leg["wait"] >= 0
        if key != depot:
            assert key not in visited
            visited.add(key)
            assert math.isclose(leg["finish"] - leg["start"], 1200)
            assert any(a <= leg["start"] and leg["finish"] <= b for a, b in leads[key]["intervals"])
            assert leg["score"] == 3 * len(set(leads[key]["product_categories"].split("|")) & {"Packaging", "Cleaning"})
            if last != depot:
                assert matrix[last, key] == (leg["drive_meters"], leg["drive_seconds"])
        last, clock = key, leg["finish"]
    assert last == depot and len(visited) == 5
    assert clock <= 12 * 3600 and math.isclose(clock, plan["return_time"])
    for field, total in [("score", "total_points"), ("drive_meters", "total_meters"),
                         ("drive_seconds", "driving_seconds"), ("wait", "waiting_seconds")]:
        assert math.isclose(sum(s[field] for s in plan["schedule"]), plan[total], abs_tol=.1)
    print("Verified 105 records, 100 dashboard leads, 10000 matrix pairs and six Monday legs.")


if __name__ == "__main__":
    verify()
