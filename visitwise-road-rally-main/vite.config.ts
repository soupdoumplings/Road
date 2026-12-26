// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

// Publish only the public Road workspace. Keep the verified dataset and solver in one place.
const roadFiles = [
  "index.html",
  "dashboard.css",
  "dashboard.js",
  "favicon.svg",
  "map-data.js",
  "route-data.js",
  "osm/wholesalers.js",
  "vendor/leaflet.js",
  "vendor/leaflet.css",
  "vendor/LEAFLET-LICENSE",
  "data.csv",
  "LeadAtlas.html",
  "wholesale-leads.csv",
];
for (const file of roadFiles) {
  const target = resolve("public/road", file);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(resolve("..", file), target);
}

export default defineConfig({
  nitro: { preset: "node-server" },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
