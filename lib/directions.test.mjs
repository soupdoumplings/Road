import test from "node:test";
import assert from "node:assert/strict";
import { parse } from "csv-parse/sync";
import { nextRoutes } from "./calendar.mjs";
import { dayDirections, legDirections } from "./directions.mjs";
import { exportWeek } from "./export.mjs";

const coords = (r) =>
  r.lead_id === "HERALD-DEPOT"
    ? "Herald College Kathmandu, Naxal Bhagawati Marga, Kathmandu, Nepal"
    : r.latitude + "," + r.longitude;
function checkLink(href, from, to, via = []) {
  const url = new URL(href);
  assert.equal(url.origin + url.pathname, "https://www.google.com/maps/dir/");
  assert.equal(url.searchParams.get("api"), "1");
  assert.equal(url.searchParams.get("travelmode"), "driving");
  assert.equal(url.searchParams.get("origin"), coords(from));
  assert.equal(url.searchParams.get("destination"), coords(to));
  assert.equal(
    url.searchParams.get("waypoints"),
    via.length ? via.map(coords).join("|") : null,
  );
}
test("all seven round trips and 42 driving links follow the itinerary and CSV", () => {
  const week = nextRoutes();
  const csv = parse(exportWeek(week), { columns: true });
  assert.equal(week.length, 7);
  for (const [day, plan] of week.entries()) {
    const { depot, schedule } = plan;
    assert.equal(schedule.length, 6);
    checkLink(dayDirections(plan), depot, depot, schedule.slice(0, -1));
    assert.equal(csv[day * 7].Map, dayDirections(plan));
    let from = depot;
    for (const [i, to] of schedule.entries()) {
      const url = legDirections(plan, i);
      checkLink(url, from, to);
      assert.equal(csv[day * 7 + i + 1].Map, url);
      from = to;
    }
    assert.equal(coords(from), coords(depot));
  }
});
