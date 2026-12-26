# LeadAtlas | Nepal sales route planner

LeadAtlas helps a field salesperson choose which shops to visit, in which order, before closing time. This is a single-agent hackathon prototype. The team can run it from one HTML file and test the scheduling algorithm independently with Node.js.

## Traffic feedback and shared reports

Opening the app loads the six public Kathmandu shop pins on OpenStreetMap and calls the OSRM public demo for travel times and road geometry. No device location is requested on startup. The offline grid is available separately. The public endpoint is only for small demonstrations. Use a trusted private road service before tracking field staff or routing private customer data.

- **GPS movement** checks 45–75 seconds of recent positions with accuracy within 30 m. It shows slow movement below 8 km/h and distinguishes a stationary reading below 1 km/h. Displacement is a fallback when no reliable speed series is available. Walking, parking and poor reception can look like congestion. No delay is assigned automatically from GPS.
- **Local driver reports** last 30 minutes in page memory. Choose the affected shop and a 5, 10 or 20 minute delay, blocked approach or closed shop. Replanning adds minutes to incoming trips or omits the affected shop. This does not prohibit driving through the same road on another leg. Clear a report to remove its effect. Uploading a new file or resetting the demo clears reports and disconnects the feed.
- **Team mode** is optional. Run `python relay.py` with Python 3.10+ in this folder. Open [the local app](http://127.0.0.1:8765) in two browser windows, expand **Share reports with your team** and enter the temporary console token in each. Share a report in one window. The other checks every ten seconds. Use the same site IDs. Anyone with the token can clear or overwrite a team report. Restarting the server clears all reports. The relay binds to loopback and only stores site IDs, issues and server timestamps. Use a private HTTPS deployment with individual accounts and access control before a field pilot. Never commit tokens.
- **External traffic feed** is an alternative to team mode. A trusted HTTPS endpoint must support browser CORS and return the JSON below. Replace the example timestamp with the current UTC time. Use an integer delay from 1–180 or a blocked flag. The browser polls once per minute and drops records older than 15 minutes. It matches site, falling back to id. A block takes precedence over delays. The larger of simultaneous local and remote delays wins. Expired reports are checked every five seconds while the tab is active. Connection errors are visible and old reports expire normally.

```json
{"reports":[{"site":"5254376922","delay":10,"at":"2026-12-26T09:00:00Z"},{"site":"5418222979","blocked":true,"at":"2026-12-26T09:02:00Z"}]}
```

No citywide traffic provider is connected. OSRM times are base estimates. A live API request does not establish current congestion. The app labels missing reports as unknown. In a browser test, a simulated block at Chhetrapati Mart reduced six planned visits to five and changed the live OSRM loop from 7.50 to 6.50 km. The shorter trip serves fewer shops. No real incident was asserted.

## Try the Kathmandu shop loop

Open [LeadAtlas.html](../LeadAtlas.html) for the default six-shop route. Click **Reload Kathmandu route** to reset it. The app parses the same [demo CSV](../kathmandu-demo.csv) you can download in the toolbar. It requests directed driving times, schedules the stops and draws the actual road geometry including the return. A service failure is reported instead of substituting a straight line.

For your own geographic CSV, choose the file, allow map tiles, click the depot on the map and select **Optimise route**. Confirm the endpoint before sending coordinates. Keep private locations off public services. Local x/y files continue to use a grid.

### Test run on 26 December 2026

We queried OpenStreetMap for shop locations, then used the OSRM driving table and route services. Shop names and coordinates are mapped records. Demand, service duration and opening hours are illustrative. Confirm business status and entrances in person.

| Order | Stop | Scheduled service, Nepal time |
|---|---|---|
| Start | 27.7121, 85.3140 | Depart 09:00 |
| 1 | R.K. Store | 09:02–09:12 |
| 2 | Krishna Bakery | 09:13–09:23 |
| 3 | Tuladhar Store | 09:26–09:36 |
| 4 | Chhetrapati Mart | 09:39–09:49 |
| 5 | Weizen Bakery | 09:52–10:02 |
| 6 | Ji Kirana Store | 10:04–10:14 |
| Return | Original depot | 10:16 |

Seven legs covering 7.503 km. OSRM estimated 844.9 seconds of driving. Rounding each leg up gives 16 travel minutes plus 60 minutes at shops. This excludes congestion, parking and any walk from the road. Results may change with map updates.

### Gali checks

- The test flagged a **74 m offset at Weizen Bakery**. Orange dashes measure the gap between the road match and shop pin. They do not describe a walkable path. Verify parking and access before promising an arrival time. Enable **Skip distant road matches** to exclude such stops. The default warning threshold is 25 m.
- Add optional CSV columns **access** and **width_m** for verified approach information. Access values foot, foot_only, steps, pedestrian, closed, private or no exclude the stop. Road mode also excludes approaches below the chosen minimum width. Enter the threshold appropriate for your vehicle plus clearance. These filters apply to shop approaches. They cannot certify every road along a route.
- The bundled sample matches pairs of road node IDs to a limited OpenStreetMap snapshot. In this test 12 of 364 segments had a width or maximum width at most 4 m. 185 had no matched width. Missing data is unknown. This warning does not reroute around narrow intermediate streets. Use an appropriate vehicle profile and local checks. The demo uses driving, with no claim of motorcycle or van suitability.
- Demo locations and the embedded road tag extract are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under ODbL 1.0. Source via Overpass on 26 December 2026. IDs in the demo CSV are OSM node IDs. No distributor records are bundled.

### Live tracker

**Start live GPS** asks for browser permission and road server approval when using road mode. The blue dot and accuracy circle update as the device moves. **Follow position** pans the map. The last 300 location samples stay in page memory. Mark a stop **Done** to replan from the current location. **Stop & clear GPS** ends the watch and clears the trail. A stop clears the local view only, not requests already sent to a provider.

The tracker follows one device in the foreground. It does not publish GPS positions to team members or track in the background. Testing used simulated GPS movement and live road queries. Do a field check before dispatch. The bundled demo assumes 08:00–20:00 hours. Adjust the shift end when starting GPS after 13:00.

### Supplier CSV compatibility

The supplier layout in data.csv supports lead_id, name, latitude, longitude, opens_local, closes_local, weekly_hours_local and weekly_demand_cases. The importer mapped 103 of 105 rows in the tested file and omitted two missing pin pairs. Select a weekday or use GPS for today's Nepal time. Weekly intervals like Mo-Fr 09:00-17:00 determine availability. Missing or unsupported schedules stay out of the plan. Blank demand stays unknown and the objective is visit count. Public demo mode uses the nearest 12 eligible suppliers. For larger runs use a trusted routing server. Do not treat the shortlist as a global optimum.

## Monday wholesale route

Serve the repository over HTTP and open LeadAtlas. Select **Load Monday wholesale route** to load [wholesale-leads.csv](../wholesale-leads.csv). The preset starts and returns at Herald College Kathmandu on Monday, with a 09:00 departure, a 12:00 deadline, and up to five visits of 20 minutes each. Select **Optimise route** to approve the OSRM request and show the stop order, wait times, and road geometry. The CSV can also be downloaded and imported directly.

The dataset contains six public-source leads. Each row records wholesale-only evidence, product categories, a visit address, map coordinates and source, and a published weekly schedule in Nepal time. The file distinguishes business pins, directory coordinates, and the mall location used to drive to an indoor shop. The current dataset covers Kathmandu Metropolitan City within the valley. Weekly demand is unknown, so the planner maximises the number of visits before comparing travel time.

In the road-routing check, the planner stopped at Killer Denim, DENIM CLUB, C-15 Jeans, LIVE on DENIM Original Clothing and International Paper Bag Industries. The rounded schedule returned at 11:07. The six road legs totalled 7.86 km.

## Other ways to test

1. Download [LeadAtlas.html](../LeadAtlas.html) using GitHub's **Download raw file** button. Open the saved file in a modern browser. GitHub's source viewer displays the code.
2. Expand **Separate two-point road test** at the bottom and select **Test live route**. Change either coordinate or click the map to choose a destination. **Use my GPS as start** fills the first field after permission. Check both points before sending the request.
3. Select **Offline grid** for synthetic coordinates or choose a CSV. Set the shift, speed, duration and return policy. Compare **Highest total demand** with **Most sites visited**. Export the selected schedule.
4. For GPS on a laptop, serve the folder locally with `python -m http.server 8000 --bind 127.0.0.1` and open [the local planner](http://localhost:8000/LeadAtlas.html). Use HTTPS for a deployed phone test. GPS permission and connectivity are required for live features.

The grid planner can run locally. The map uses Leaflet from unpkg and OpenStreetMap tiles. The initial two-point route is a saved example. Select **Test live route** to refresh that example. The two-point test is separate from the multi-stop planner.

### Kathmandu test on 26 December 2026

| Input or result | Value |
|---|---|
| Start, latitude and longitude | 27.7121, 85.3140 |
| Destination near Dhobidhara Marg | 27.7089, 85.3240 |
| OSRM driving distance | 1,772.9 m |
| Estimated duration | 177 seconds |
| Distance from pins to matched roads | About 6 m and 17 m |

[Repeat the API request](https://router.project-osrm.org/route/v1/driving/85.314,27.7121;85.324,27.7089?overview=full&geometries=geojson). The API takes longitude first. The screen takes latitude first. The duration is a routing estimate without a live congestion feed. A snapped point may land on the wrong side of a wall or gali. Check the entrance before dispatch.

## CSV contract

Save this synthetic example locally as a CSV.

```csv
id,site,name,demand,x,y,opens,closes
L1,S1,Sample Grocery,42,2,1,09:00,10:00
L2,S2,Sample Shop,34,4,1,09:35,11:00
L3,S3,Sample Depot,22,4,3,10:00,11:30
```

For a geographic file replace x and y with latitude and longitude. For example, use this pair of public test coordinates with fictional demand and hours.

```csv
id,site,name,demand,latitude,longitude,opens,closes
A,A,Test point A,15,27.7121,85.3140,09:00,17:00
B,B,Test point B,20,27.7089,85.3240,09:00,17:00
```

- Supply 1–500 records under 2 MB. Use unique IDs, nonnegative demand and same-day 24-hour times. The geographic aliases lat and lon or lng are supported.
- Site is optional. Matching site IDs with identical coordinates, hours and demand count once. Conflicting values stop the import for review. Different businesses may share a coordinate.
- Extra columns such as hint and categories are available for future profiling. The current planner uses demand as a proxy for business value. Demand is neither predicted revenue nor a conversion probability.
- Never treat arbitrary grid values as Nepal coordinates. Grid speed uses grid units per hour. Geographic direct estimates use km/h.

## From a file to a route

```mermaid
flowchart TD
 A[Validate CSV and group sites] --> B{Location type}
 B -->|Grid| C[Euclidean travel times]
 B -->|Geographic| D[Manual depot or device GPS]
 D --> E{Travel model}
 E -->|Estimate| F[Great-circle distance]
 E -->|Road| G[OSRM directed time matrix]
 C --> H[Build candidate schedules]
 F --> H
 G --> H
 H --> I[Improve feasible visit orders]
 I --> J[Compare baseline and export]
 J -->|GPS update or completed stop| D
```

**Geographic mode.** Select direct estimates or configure an authorised [OSRM Table service](https://project-osrm.org/docs/v5.24.0/api/#table-service) with a Nepal road graph, browser CORS support and the appropriate server profile. Enter its base URL, excluding /table/v1. Confirm before sending coordinates. The server must support up to 80 input points per matrix batch and the selected route length. The public test endpoint is capped in the app at 20 shops. A profile name alone cannot change the access rules baked into the graph. Unreachable pairs are excluded. Failure stops road planning instead of silently using direct distances.

**GPS mode.** The device replaces the departure point and shift start with its position and current Nepal time. The initial depot remains the return point. Fresh fixes trigger replanning at most once per minute. Mark a visit **Done** to remove it from subsequent plans. Completed visits are kept in memory only. Reloading the page or importing a file clears them. The geographic road planner draws OSRM geometry. The direct estimate uses straight lines. Neither gives turn-by-turn navigation.

## Algorithm and rationale

With optional visits, one shift and an opening window per shop, this is an **orienteering problem with time windows**. The model assumes that every visit is optional. Confirm mandatory stops, depot, travel units, working hours and service length with the organiser or pilot distributor.

[solver.js](../solver.js) exposes the same function embedded in the HTML file. Run [test.js](../test.js) with `node test.js` after edits. No packages are needed for these tests.

```js
const {solve} = require('./solver')
const points = [{}, {}, {d: 42, a: 540, b: 600}]
const minutes = [[0,0,6], [0,0,6], [7,7,0]]
const {best, base} = solve(points, minutes, 540, 780, 10, true, 'd')
console.log(best.path, best.d, best.at) // [2], 42, 563 (09:23)
```

Index 0 is the current origin, 1 is the return depot and 2 onward are shops. Each shop has demand d, opening minute a and closing minute b. Supply a square directed travel matrix in whole minutes, using Infinity for unavailable legs. The final arguments are departure, deadline, service minutes, return policy, goal (d for demand, n for count) and an optional maximum number of visits.

1. Build a nearest-feasible baseline. Also try value per elapsed minute, earliest closing, highest demand and earliest completion.
2. At each stop compute arrival from the previous departure plus travel. Wait until opening when early. Finish service by closing and allow time for any required return.
3. Try 2-opt segment reversals, insertions and single-stop substitutions. Re-evaluate the whole order because one-way streets and opening hours make reversal costs asymmetric.
4. Keep the highest score, then prefer lower travel time and earlier completion. Stop after no improvement, 16 passes or 30,000 candidate checks. The method is a heuristic with no global optimality guarantee.

Dijkstra and A* solve paths between positions on a road graph. They do not select a valuable subset of shops. The road server supplies pairwise costs. The scheduling layer selects stops. Compare against [OR-Tools](https://developers.google.com/optimization/routing) with optional visits before scaling to fleets. Ant colony optimisation is a future comparison if runtime and reproducibility justify it. Neither solver is required in this version.

### Measured grid results

The private hackathon input contained 210 listings across 209 distinct sites. The source CSV is excluded from this public repo. The team can rerun it with the authorised copy. The following settings are assumptions for the demo.

| Setting | Value |
|---|---|
| Shift and origin | 09:00–13:00, grid (0,0), return required |
| Speed and service | 20 grid units/hour, 10 minutes per stop |
| Goal | Maximise demand, round travel up per leg |

| Metric | Nearest feasible | Improved schedule |
|---|---:|---:|
| Sites served | 10 | 13 |
| Demand units | 312 | 677 |
| Travel minutes | 35 | 110 |

The improved route captured 117% more demand at a cost of 75 additional travel minutes. It finished at 13:00. This does not establish fuel savings or sales uplift. The comparison uses a computed baseline. Request the distributor's actual route to measure real impact.

**QA.** Automated checks cover waiting, deadlines, return requirements, inaccessible stops, uniqueness, baseline comparisons and parity between the standalone and embedded solver. Browser testing covered the public coordinate request and CSV import. GPS motion and unavailable road pairs were simulated. Real vehicle tracking, road accessibility and traffic accuracy still need field trials.

