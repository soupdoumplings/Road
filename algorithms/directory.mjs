import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";

export function loadDirectory() {
  const read = (file) => readFileSync(file, "utf8");
  const rows = parse(read("datasets/kathmandu_distributor_labels.csv"), {
    columns: true,
    bom: true,
    skip_empty_lines: true,
  });
  const notes = JSON.parse(read("datasets/location-notes.json"));
  const seen = new Set();
  return rows.map((row) => {
    const key = row.lead_id;
    const extra = notes[key];
    const latitude = Number(row.latitude.trim() || extra?.latitude);
    const longitude = Number(row.longitude.trim() || extra?.longitude);
    if (
      !key ||
      seen.has(key) ||
      !row.name ||
      !(latitude > 27 && latitude < 28 && longitude > 85 && longitude < 86)
    )
      throw Error("Invalid location or duplicate lead: " + key);
    seen.add(key);
    const supplied = Boolean(row.latitude.trim() && row.longitude.trim());
    return {
      ...row,
      latitude,
      longitude,
      precision: supplied ? "CSV pin" : extra.precision,
      note: supplied ? row.pin_source_type : extra.note,
      source: supplied ? row.pin_source_url : extra.source,
    };
  });
}

export function savedMonday() {
  // Keep the existing schedule and geometry, never use its smaller directory as the CSV.
  const raw = readFileSync("route-data.js", "utf8").trim();
  const { leads, ...snapshot } = JSON.parse(
    raw.replace(/^window\.ROAD_PLAN\s*=\s*/, "").replace(/;$/, ""),
  );
  return snapshot;
}
