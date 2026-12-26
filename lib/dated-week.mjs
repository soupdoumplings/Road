export function shiftDay(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function sunday(iso) {
  return shiftDay(iso, -new Date(iso + "T00:00:00Z").getUTCDay());
}
export function datedWeek(templates, first, edits) {
  const byDay = [];
  for (const p of templates) byDay[new Date(p.date).getUTCDay()] = p;
  return byDay.map((base, i) => {
    const date = shiftDay(first, i);
    const label = new Date(date).toLocaleDateString("en-US", {
      timeZone: "UTC",
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    return { ...(edits[date] || base), date, label };
  });
}
