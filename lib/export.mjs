function exact(seconds) {
  const s = Math.round(seconds);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export function exportWeek(routes) {
  const lines = [
    [
      "Date (Nepal)",
      "Day",
      "Stop",
      "Lead ID",
      "Business",
      "Latitude",
      "Longitude",
      "Drive m",
      "Depart previous",
      "Arrival",
      "Wait seconds",
      "Visit start",
      "Leave",
      "Product points",
      "Map",
    ],
  ];
  for (const plan of routes) {
    const office = plan.depot;
    lines.push([
      plan.date,
      plan.label.slice(0, 3),
      "Departure",
      office.lead_id,
      office.name,
      office.latitude,
      office.longitude,
      0,
      "",
      "",
      0,
      "",
      exact(plan.departure),
      0,
      office.source_url,
    ]);
    plan.schedule.forEach((s, i) => {
      const back = i === plan.schedule.length - 1;
      lines.push([
        plan.date,
        plan.label.slice(0, 3),
        back ? "Return" : i + 1,
        s.lead_id,
        s.name,
        s.latitude,
        s.longitude,
        s.drive_meters,
        exact(s.depart),
        exact(s.arrive),
        Math.round(s.wait),
        back ? "" : exact(s.start),
        back ? "" : exact(s.finish),
        s.score,
        "https://www.google.com/maps/search/?api=1&query=" +
          s.latitude +
          "," +
          s.longitude,
      ]);
    });
  }
  return (
    lines
      .map((row) =>
        row
          .map(
            (v) =>
              '"' +
              String(v)
                .replace(/^[=+@-]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n") + "\r\n"
  );
}
