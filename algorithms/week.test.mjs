import test from "node:test";
import assert from "node:assert/strict";
import { chooseWeek, windowFor } from "./week.mjs";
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
  assert.deepEqual(windowFor("Su-Fr 09:00-15:00", 0), [32400, 54000]);
  assert.equal(windowFor("Su-Fr 09:00-15:00", 6), null);
  assert.deepEqual(windowFor("Mo-Su 00:00-24:00", 6), [0, 86400]);
});
test("35 unique CSV businesses, open throughout service, seven road returns by noon", () => {
  const selected = chooseWeek();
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
        const r = selected[day][i];
        assert.equal(s.lead_id, r.lead_id);
        assert.equal(s.name, r.name);
        const [open, close] = windowFor(r.weekly_hours_local, day);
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
  const lines = parse(exportWeek(week), { columns: true });
  assert.equal(lines.length, 42);
  assert.equal(lines.filter((r) => r.Stop === "Return").length, 7);
});
