import { mkdirSync, copyFileSync, cpSync } from "node:fs";
mkdirSync("public/osm", { recursive: true });
for (const file of [
  "LeadAtlas.html",
  "wholesale-leads.csv",
  "favicon.svg",
  "map-data.js",
  "osm/wholesalers.js",
]) {
  copyFileSync(file, "public/" + file);
}
cpSync("vendor", "public/vendor", { recursive: true });
copyFileSync("datasets/kathmandu_distributor_labels.csv", "public/data.csv");
