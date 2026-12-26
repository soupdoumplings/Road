import { writeFileSync } from "node:fs";
import { savedMonday } from "../algorithms/directory.mjs";
import {
  chooseWeek,
  windowFor,
  start,
  service,
  deadline,
} from "../algorithms/week.mjs";
const monday = savedMonday();
const { depot } = monday;
const plans = [];
const round = (n) => Math.round(n * 10) / 10;
for (const [day, stops] of chooseWeek().entries()) {
  if (day === 1) {
    plans.push(monday);
    continue;
  }
  const points = [depot, ...stops, depot];
  const url =
    "https://routing.openstreetmap.de/routed-car/route/v1/driving/" +
    points.map((r) => r.longitude + "," + r.latitude).join(";") +
    "?overview=full&geometries=geojson&steps=true&continue_straight=false";
  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "RoadKathmandu/1.0 (https://github.com/soupdoumplings/Road)",
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok)
    throw Error(response.status + " " + (await response.text()).slice(0, 150));
  const { routes, waypoints } = await response.json();
  const route = routes[0];
  let clock = start;
  const schedule = route.legs.map((leg, i) => {
    const r = points[i + 1],
      back = r === depot;
    const [opening, closing] = back
      ? [0, deadline]
      : windowFor(r.weekly_hours_local, day);
    const depart = clock,
      arrive = round(clock + leg.duration),
      begin = Math.max(arrive, opening);
    clock = begin + (back ? 0 : service);
    if (clock > closing || clock > deadline)
      throw Error("Infeasible route " + day + " " + r.name);
    const { lead_id, name, latitude, longitude, locality } = r;
    return {
      lead_id,
      name,
      latitude,
      longitude,
      locality,
      depart,
      arrive,
      start: begin,
      finish: clock,
      wait: round(begin - arrive),
      drive_seconds: leg.duration,
      drive_meters: leg.distance,
      opening,
      closing,
      score: back ? 0 : 3,
      offset: Math.round(waypoints[i + 1].distance),
      steps: leg.steps.map((s) => ({
        type: s.maneuver.type,
        modifier: s.maneuver.modifier,
        name: s.name,
        distance: s.distance,
      })),
    };
  });
  plans.push({
    depot,
    schedule,
    geometry: route.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
    return_time: clock,
    total_meters: route.distance,
    total_points: schedule.reduce((a, b) => a + b.score, 0),
    source: monday.source,
  });
  console.log(
    day,
    route.distance,
    clock,
    Math.max(...schedule.map((r) => r.offset)),
  );
  await new Promise((done) => setTimeout(done, 1600));
}
writeFileSync(
  "datasets/week-routes.json",
  JSON.stringify(plans.map((r, i) => (i === 1 ? null : r))),
);
