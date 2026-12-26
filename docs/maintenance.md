# Maintaining Road

## How the components fit together

The dashboard and planner are two browser applications. The dashboard reads a frozen snapshot. The planner creates a new schedule in memory. Editing a CSV on disk does not rewrite the saved route.

| Component | Responsibility |
|---|---|
| index.html, dashboard.js, dashboard.css | Display the Monday plan, map, directory and optional discovery panel |
| route-data.js, map-data.js, vendor/ | Supply the saved schedule, local road geometry and Leaflet |
| osm/wholesalers.js | Fetch and validate named wholesale candidates for CSV export |
| LeadAtlas.html | Parse CSVs, request road times and geometry, display GPS and schedule visits |
| solver.js | Standalone copy of the embedded scheduler for Node.js |
| relay.py | Serve the planner and a token-protected, in-memory team report endpoint |

## Release checks

1. Run the three offline checks in the [README](../README.md). Avoid Python's -O flag because the snapshot checker uses assertions.
2. Open the dashboard without a network connection. Expect 100 leads and a 14.45 km route. Search for Brand and Box, inspect the opening time, then replay the route. Check for horizontal overflow at phone width.
3. Test the discovery button and a failed request. Verify that the saved schedule stays intact and that spreadsheet formula prefixes are escaped in exports. Fill in unknown demand and times before import.
4. Open the planner. Expect numbered stops on a street map when internet access is available. Verify the route returns to the depot. Test a blocked entrance, a delayed approach, report expiry, a missing location and an impossible time window.
5. Run `python relay.py`. Open the printed address in two tabs with the same dataset and token. Share a block, wait for the second tab to refresh, clear it and verify the stop becomes eligible again.
6. Test GPS with permission granted and denied. Verify that stopping clears the trail. Simulated GPS is useful for regression checks. Actual vehicle clearance and travel times need a field run.

## What the checks prove

- test.js compares the standalone and browser solver functions, checks scheduling edge cases and evaluates 60 deterministic scenarios. Update both copies together.
- osm/wholesalers.test.js uses controlled responses, including malformed data, duplicate IDs, invalid coordinates and partial API failures.
- verify_data.py checks identity and pin consistency, unique directed matrix pairs, service times, waits, Monday windows, intermediate leg costs and route totals. Review expected counts when intentionally refreshing the snapshot. The test does not contact businesses or reconstruct missing depot costs.

## Common problems

| Symptom | Action |
|---|---|
| Blank dashboard map | Keep the vendor directory and both data scripts beside index.html. Check the browser console for missing files. |
| Live planner cannot load streets | Verify network access to Leaflet, OpenStreetMap and the selected OSRM server. The grid remains available for synthetic coordinates. |
| No visits fit | Check Nepal time, shift end, service time, return policy, access flags and report expiry. |
| A supplier is missing | Check the pin, weekday hours and shortlist. A shop can appear on the map without being eligible for a visit. |
| Feedback does not sync | Use the relay address rather than the static server, confirm matching IDs and token, and wait for the next poll. |
| A journey looks too fast | Base times do not include live congestion, loading, parking or walking from the road. Record actual times before making dispatch promises. |
