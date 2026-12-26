# Kathmandu Valley wholesale leads from OpenStreetMap

Run from the repository root with Node.js 22 or later. No packages or API keys are needed.

```sh
node osm/wholesalers.js
node --test osm/wholesalers.test.js
```

The first command makes one read-only [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API) request and creates `kathmandu-wholesalers.csv`. Pass a different output path as the first argument to save another snapshot. Existing files are protected. The tests run offline.

## Before routing

1. Review the source URL for each [shop=wholesale](https://wiki.openstreetmap.org/wiki/Tag:shop%3Dwholesale) object. The search rectangle (27.58–27.82 N, 85.20–85.53 E) approximates the Valley. Confirm the actual business, service area and entrance. A building or relation center may be off the road. Distinct OSM objects can describe the same shop.
2. Remove unrelated or duplicate businesses. Only named objects with usable positions are exported. OpenStreetMap coverage varies. A wholesale tag does not establish what a business buys.
3. Fill weekly demand in cases and same-day opens and closes in HH:MM for your visit date. Raw opening_hours is preserved as osm_hours for review. The geographic planner requires these three fields before CSV import.

The query stops at 501 objects so the tool can reject results above the planner's 500-row limit. Narrow the bounds in wholesalers.js if needed. Reuse the downloaded CSV to avoid repeated requests to the shared service.

Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License (ODbL). Keep attribution and review the licence before sharing derived data.
