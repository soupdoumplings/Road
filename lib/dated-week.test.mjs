import { test } from "node:test";
import assert from "node:assert/strict";
import { datedWeek, shiftDay, sunday } from "./dated-week.mjs";
import { nextRoutes } from "./calendar.mjs";
import { dayDirections, legDirections } from "./directions.mjs";
test("edits follow their calendar date across weeks and the year boundary", () => {
  const templates = nextRoutes(new Date("2026-12-30T08:00:00Z"));
  const first = sunday(templates[0].date);
  assert.equal(first, "2026-12-27");
  const original = datedWeek(templates, first, {});
  const later = shiftDay(first, 7);
  const base = original[0];
  const edit = {
    ...base,
    schedule: [base.schedule[1], base.schedule[0], base.schedule.at(-1)],
  };
  const changes = { [later]: edit };
  assert.deepEqual(datedWeek(templates, first, changes), original);
  const future = datedWeek(templates, later, changes);
  assert.equal(future[0].date, "2027-01-03");
  assert.equal(future[6].date, "2027-01-09");
  assert.notEqual(dayDirections(future[0]), dayDirections(base));
  assert.notEqual(legDirections(future[0], 0), legDirections(base, 0));
  assert.equal(dayDirections(future[1]), dayDirections(original[1]));
});
