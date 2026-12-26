export function filterBusinesses(rows, query, district, product) {
  const words = query.toLowerCase().trim().split(/\s+/);
  return rows.filter((r) => {
    const text = [
      r.name,
      r.lead_id,
      r.locality,
      r.municipality,
      r.district,
      r.business_label,
      r.product_categories,
    ]
      .join(" ")
      .toLowerCase();
    return (
      (!district || r.district === district) &&
      (!product || r.product_categories?.split("|").includes(product)) &&
      words.every((word) => text.includes(word))
    );
  });
}
export const coords = (r) => [r.latitude, r.longitude];
export function time(seconds) {
  const m = Math.floor(seconds / 60);
  return (
    (Math.floor(m / 60) % 12 || 12) +
    ":" +
    String(m % 60).padStart(2, "0") +
    (m < 720 ? " AM" : " PM")
  );
}
export const kind = (r) =>
  r.precision === "Area only"
    ? "area"
    : r.product_categories?.includes("|")
      ? "both"
      : r.product_categories?.toLowerCase() || "unknown";
