import { loadDirectory, savedMonday } from "../algorithms/directory.mjs";
import { writeFileSync } from "node:fs";
const locations = loadDirectory().filter(
  (r) => r.precision === "CSV pin" && r.weekly_hours_local,
);
const depot = savedMonday().depot;
const payload = {};
for (let i = 0; i < locations.length; i += 50) {
  const points = [depot, ...locations.slice(i, i + 50)];
  const url =
    "https://routing.openstreetmap.de/routed-car/table/v1/driving/" +
    points.map((r) => r.longitude + "," + r.latitude).join(";") +
    "?annotations=distance,duration";
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "RoadKathmandu/1.0 (https://github.com/soupdoumplings/Road)",
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw Error(res.status + " " + (await res.text()).slice(0, 170));
  const obj = await res.json();
  console.log(obj.code, obj.durations.length);
  points.forEach(({ lead_id }, j) => {
    payload[lead_id] = [
      [obj.distances[0][j], obj.durations[0][j]],
      [obj.distances[j][0], obj.durations[j][0]],
    ];
  });
  await new Promise((done) => setTimeout(done, 1300));
}
writeFileSync("datasets/depot-legs.json", JSON.stringify(payload, null, 2));
