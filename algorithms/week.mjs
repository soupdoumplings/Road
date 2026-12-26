import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import { loadDirectory, savedMonday } from "./directory.mjs";
const days = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
export const start = 9 * 3600,
  service = 1200,
  deadline = 12 * 3600;
function seconds(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 3600 + m * 60;
}
// Only the explicit day lists, ranges and single windows used by this CSV.
export function windowFor(text, weekday) {
  if (!text) return null;
  for (const part of text.split(";")) {
    const match = part.trim().match(/^([a-zA-Z,-]+) (\d\d:\d\d)-(\d\d:\d\d)$/);
    if (!match) throw Error("Unsupported opening hours: " + part);
    const [, spec, a, b] = match;
    const open = spec.split(",").some((term) => {
      const [from, to = from] = term.split("-").map((x) => days.indexOf(x));
      if (from < 0 || to < 0) throw Error("Unknown day: " + term);
      return (weekday - from + 7) % 7 <= (to - from + 7) % 7;
    });
    if (open) return [seconds(a), seconds(b)];
  }
  return null;
}
export function chooseWeek() {
  const { depot, schedule } = savedMonday();
  const all = loadDirectory().filter(
    (r) => r.precision === "CSV pin" && r.weekly_hours_local,
  );
  const legs = JSON.parse(readFileSync("datasets/depot-legs.json", "utf8"));
  const table = new Map(
    parse(readFileSync("driving-matrix.csv"), {
      columns: true,
      bom: true,
      skip_empty_lines: true,
    }).map((r) => [
      r.origin_id + "/" + r.destination_id,
      [+r.drive_distance_m, +r.drive_duration_s],
    ]),
  );
  const week = Array(7);
  week[1] = schedule
    .slice(0, -1)
    .map((s) => all.find((r) => r.lead_id === s.lead_id));
  const used = new Set(week[1]);
  // Reserve Monday's existing two dual-category leads. All remaining eligible
  // leads score three points, so compare five-stop trips by road distance.
  const candidates = days.map((_, d) =>
    all.filter((r) => !used.has(r) && windowFor(r.weekly_hours_local, d)),
  );
  const order = [0, 2, 3, 4, 5, 6].sort(
    (a, b) => candidates[a].length - candidates[b].length,
  );
  for (const d of order) {
    const pool = candidates[d]
      .filter((r) => !used.has(r))
      .sort((a, b) => a.lead_id.localeCompare(b.lead_id));
    const windows = pool.map((r) => windowFor(r.weekly_hours_local, d));
    const edges = [...pool, depot].map((from) =>
      pool
        .map((to, index) => {
          const [meters, duration] =
            from === depot
              ? legs[to.lead_id][0]
              : table.get(from.lead_id + "/" + to.lead_id);
          if (!Number.isFinite(meters) || !Number.isFinite(duration))
            throw Error("Missing road leg");
          return { index, meters, duration };
        })
        .sort((a, b) => a.meters - b.meters),
    );
    let best = Infinity,
      chosen;
    const path = [];
    function visit(last, clock, dist) {
      if (path.length === 5) {
        const [meters, duration] = legs[pool[last].lead_id][1];
        if (
          Number.isFinite(meters) &&
          Number.isFinite(duration) &&
          clock + duration <= deadline - 600 &&
          dist + meters < best
        ) {
          best = dist + meters;
          chosen = path.map((i) => pool[i]);
        }
        return;
      }
      for (const { index, meters, duration } of edges[last]) {
        if (dist + meters >= best) break;
        if (path.includes(index)) continue;
        const [open, close] = windows[index];
        const finish = Math.max(clock + duration, open) + service;
        if (
          finish > close ||
          finish + (4 - path.length) * service > deadline - 600
        )
          continue;
        path.push(index);
        visit(index, finish, dist + meters);
        path.pop();
      }
    }
    visit(pool.length, start, 0);
    if (!chosen) throw Error("No feasible five-stop route for " + days[d]);
    week[d] = chosen;
    chosen.forEach((r) => used.add(r));
  }
  return week;
}
