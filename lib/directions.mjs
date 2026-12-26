function point(stop) {
  return [stop.latitude, stop.longitude].join(",");
}

// Only public coordinates from the saved plan are passed to Google Maps.
function directions(from, to, via = []) {
  const params = new URLSearchParams({
    api: "1",
    origin: point(from),
    destination: point(to),
    travelmode: "driving",
  });
  if (via.length) params.set("waypoints", via.map(point).join("|"));
  return "https://www.google.com/maps/dir/?" + params.toString();
}

export function dayDirections(plan) {
  return directions(plan.depot, plan.depot, plan.schedule.slice(0, -1));
}

export function legDirections(plan, index) {
  return directions(
    index === 0 ? plan.depot : plan.schedule[index - 1],
    plan.schedule[index],
  );
}
