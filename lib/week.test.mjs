import test from "node:test";
import assert from "node:assert/strict";
import { loadDirectory } from "./directory.mjs";
import { exportWeek } from "./export.mjs";
import { nextRoutes } from "./calendar.mjs";
import { parse } from "csv-parse/sync";
const week = nextRoutes(new Date("2026-12-26T12:00:00Z"));
test("Nepal departure cutoff and year rollover", () => {
  assert.equal(
    nextRoutes(new Date("2026-12-26T03:14:59Z"))[0].date,
    "2026-12-26",
  );
  assert.equal(
    nextRoutes(new Date("2026-12-26T03:15:00Z"))[0].date,
    "2026-12-27",
  );
  assert.equal(week.at(-1).date, "2027-01-02");
});
test("35 unique CSV businesses, open throughout service, seven road returns by noon", () => {
  const directory = loadDirectory();
  const unique = new Set();
  assert.equal(week.length, 7);
  for (const [day, plan] of week.entries()) {
    assert.equal(plan.schedule.length, 6);
    let clock = 32400,
      meters = 0,
      points = 0;
    for (const [i, s] of plan.schedule.entries()) {
      assert.equal(clock, s.depart);
      assert.ok(s.drive_meters > 0 && s.drive_seconds > 0 && s.steps.length);
      assert.ok(Math.abs(clock + s.drive_seconds - s.arrive) < 0.11);
      assert.ok(Math.abs(s.arrive + s.wait - s.start) < 0.11);
      assert.ok(
        plan.geometry.some(
          ([lat, lon]) =>
            Math.hypot(lat - s.latitude, lon - s.longitude) < 0.001,
        ),
      );
      if (i < 5) {
        const r = directory.find((row) => row.lead_id === s.lead_id);
        assert.equal(s.lead_id, r.lead_id);
        assert.equal(s.name, r.name);
        const { opening: open, closing: close } = s;
        assert.equal(s.start, Math.max(open, s.arrive));
        assert.equal(s.finish, s.start + 1200);
        assert.ok(s.finish <= close);
        assert.equal(s.score, r.product_categories.split("|").length * 3);
        unique.add(s.lead_id);
      } else assert.equal(s.lead_id, plan.depot.lead_id);
      clock = s.finish;
      points += s.score;
      meters += s.drive_meters;
    }
    assert.equal(points, plan.total_points);
    assert.ok(Math.abs(meters - plan.total_meters) < 1);
    assert.equal(clock, plan.return_time);
    assert.ok(clock <= 43200);
  }
  assert.equal(unique.size, 35);
  assert.ok(
    week.every(
      (p) =>
        p.depot.name === "Herald College Kathmandu" &&
        p.departure === 32400 &&
        [p.geometry[0], p.geometry.at(-1)].every(
          ([a, b]) =>
            Math.hypot(a - p.depot.latitude, b - p.depot.longitude) < 0.0003,
        ),
    ),
  );
  const lines = parse(exportWeek(week), { columns: true });
  assert.equal(lines.filter((r) => r.Stop === "Departure").length, 7);
  assert.equal(lines.length, 49);
  assert.equal(lines.filter((r) => r.Stop === "Return").length, 7);
});
