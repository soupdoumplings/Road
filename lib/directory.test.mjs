import { nextRoutes } from "./calendar.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { loadDirectory } from "./directory.mjs";
import { filterBusinesses } from "./filters.mjs";
const rows = loadDirectory();
test("all 105 records mapped with explicit source quality", () => {
  assert.equal(rows.length, 105);
  assert.equal(
    new Set(rows.map((r) => r.latitude + "," + r.longitude)).size,
    105,
  );
  assert.equal(rows.filter((r) => r.precision === "CSV pin").length, 103);
  assert.equal(
    rows.find((r) => r.lead_id === "KMC-D005").precision,
    "Area only",
  );
  assert.equal(
    rows.find((r) => r.lead_id === "KMC-D006").precision,
    "Business map",
  );
  assert.ok(rows.every((r) => r.source && !r.weekly_demand_cases));
});
test("district and product filtering", () => {
  assert.deepEqual(
    ["Kathmandu", "Bhaktapur", "Lalitpur"].map(
      (d) => filterBusinesses(rows, "", d, "").length,
    ),
    [81, 12, 12],
  );
  assert.equal(
    filterBusinesses(rows, "thamel KMC-D005", "Kathmandu", "Cleaning").length,
    1,
  );
});
test("saved Monday stops still match the source and exclude inferred pins", () => {
  const plan = nextRoutes(new Date("2026-12-27T12:00:00Z"))[0];
  assert.equal(plan.schedule.length, 6);
  for (const s of plan.schedule.slice(0, -1)) {
    const r = rows.find((row) => row.lead_id === s.lead_id);
    assert.equal(r.precision, "CSV pin");
    assert.equal(r.name, s.name);
  }
  assert.equal(plan.total_points, 21);
  assert.equal(plan.schedule.at(-1).lead_id, plan.depot.lead_id);
});
