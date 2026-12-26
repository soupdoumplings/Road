# Road | Next.js dashboard

**User guide and technical reference** &nbsp; [Read the PDF](docs/Road-Handbook.pdf) or [download the editable Word guide](docs/Road-Handbook.docx).

Weekly editing and automatic sorting are now included on main. The handbook describes the earlier release. Use the startup instructions below.

From the project root, run the following with Node 24, pnpm and Python 3.10+ installed.

```sh
pnpm dev
```

This installs missing dependencies on first use, runs the Python routing notebook, refreshes the dashboard assets and starts [Road](http://127.0.0.1:3015/?view=week). New road sequences need internet access. Stop with Ctrl+C. Restart after changing routing inputs. The equivalent long form is `pnpm run dev`.

For a production run, stop the development server, run `pnpm build`, then `pnpm start -H 127.0.0.1 -p 3015`. Rebuild after changing the CSV or source code. Run `pnpm test`, `python -m unittest scripts.test_order` and `python verify_data.py` to check the importer, solver, dashboard data and historical schedule.

| Folder | Contents |
| --- | --- |
| app/ | Next.js App Router pages, React controls and interactive Leaflet map |
| datasets/ | Original 105-row CSV and separately sourced location notes |
| algorithms/ | [HeraldRoutes.ipynb](algorithms/HeraldRoutes.ipynb) calculates the seven office round trips in Python |
| lib/ | Dashboard file loading, calendar dates, filters, exports and tests |
| osm/ | Shared OpenStreetMap wholesale lookup and export |
| scripts/ | Copies the required offline map, source CSV and legacy planner assets into public/ |

**All leads** shows all 105 records. The download preserves the uploaded CSV. There are 103 supplied coordinate pairs. [Prathana Traders](https://www.prathanatraders.online/) embeds a map at 27.695, 85.334. [A to Z Center](https://www.atozcentre.com/) lists Thamel. The orange marker uses [Thamel Chowk](https://mapcarta.com/N5599095623) as an area reference only. Verify both entrances before scheduling. The offline streets cover central Kathmandu. Enable Street tiles for wider online coverage.

**7-day routes** opens at [the weekly dashboard](http://127.0.0.1:3015/?view=week). The dashboard selects the Sunday–Saturday week containing the next 09:00 departure in Nepal. Use the arrows or date picker to switch weeks. Each week starts with the weekday templates. Select Edit route to reorder, replace, add or remove visits, then Save route. Edits persist by date in this browser on this local address. Restore original resets one day. Export a CSV to share your saved week. New orders require Python 3.10+ on the Next.js server and an internet connection for OSRM. The server runs selected notebook cells and sends only public coordinates to OSRM for uncached directions. Week CSV includes stop times, waiting, both depot legs and map links. Check holiday openings, entrance access and traffic before dispatch.

Select **Full route in Google Maps** to open all five stops in order, starting and ending at Herald College. The link under each visit opens just that drive from the previous stop. Use these links if a mobile browser omits waypoints. In the weekly CSV, the Map column contains the full trip on each departure row and the individual directions on each subsequent row. Opening a link sends the listed coordinates to Google Maps, which may choose different roads or travel times from the saved OSRM plan.

The blue H marks the office at Herald College Kathmandu. Five numbered visits and the office return appear in each itinerary. All 105 leads are shown by default. Use **Route only** to zoom into the selected trip. The original dataset contains 100 records with both coordinates and published hours. There are 35 non-repeating visits, and the other 70 leads stay visible.

### Rebuild the routes

Open [HeraldRoutes.ipynb](algorithms/HeraldRoutes.ipynb) in Jupyter with Python 3.10+ and run all cells from the repository root or algorithms folder. Alternatively run `python scripts/run_notebook.py` from the root using standard Python. The notebook scores leads, selects service duration, parses weekday hours, searches directed road costs and reconstructs each schedule from the departure to the final return. It plans Monday first, then the other days in increasing order of available leads. Each day maximizes points then minimizes distance for the remaining sites. This does not guarantee the shortest week. The Next.js page reads the resulting datasets/week-routes.json on reload.

Offline inputs include driving-matrix.csv, datasets/depot-legs.json and datasets/road-cache.json. To refresh the office links and directions, set ONLINE to True in the notebook. This sends public business and office coordinates to [OSRM](https://routing.openstreetmap.de/about.html). Road data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Rebuild the business matrix separately if changing locations. The standalone LeadAtlas GPS planner and its solver.js compatibility tests remain separate from the notebook.

**OSM search** retrieves additional candidates on demand. The snapshot and original standalone files remain available for compatibility. **Live planner** opens the existing planner. Shared incident reports require the separate relay described below.

---

## Standalone tools and legacy dashboard

Road helps field teams choose suppliers to visit and plan a return trip around opening hours. Start with the saved Monday route to explore the data offline. Open LeadAtlas to build a new route from a CSV, use device GPS or report a blocked approach.

| Task | Open | Network |
|---|---|---|
| Explore the Monday schedule and search 100 suppliers | [Dashboard](index.html) | Works offline with the repository files |
| Plan a Monday visit to confirmed wholesale suppliers | [LeadAtlas](LeadAtlas.html) → **Load Monday wholesale route** | Requests road times and directions after approval |
| Plan a route, track a visit or export a schedule | [LeadAtlas](LeadAtlas.html) | Street maps and road times require internet |
| Discover additional wholesalers | Dashboard → **Find wholesalers** or [CLI guide](osm/README.md) | Makes an OpenStreetMap Overpass request |
| Share reports between local browser sessions | [Team relay](relay.py) | Loopback server and a shared temporary token |

## Run the integrated UI

From the repository root, use Node 24 and Bun to start the NEPA interface.

```sh
cd visitwise-road-rally-main
bun install --frozen-lockfile
bun run build
bun run preview
```

Open http://localhost:3000/ and choose **Road dashboard** for the saved Monday route or **Open live planner** to load the wholesale CSV. NEPA's eight example businesses are fictional. They stay separate from the Road directory. Without Google Maps credentials the demo shows a diagram of the visit order. Account access and Google road times require separate service configuration.

The build copies the public dashboard files into `public/road/` from the parent repository. Rebuild after changing the dashboard or CSVs. Run `bun run test` for the UI tests. The original static dashboard also works independently.

## Run locally

Download and extract the repository or clone it. Keep the vendor and data files next to the dashboard. GitHub's source viewer displays HTML as text.

```sh
git clone https://github.com/soupdoumplings/Road.git
cd Road
python -m http.server 8000 --bind 127.0.0.1
```

Open [the dashboard](http://127.0.0.1:8000/) or [the live planner](http://127.0.0.1:8000/LeadAtlas.html). Use Python 3.10 or later. Opening index.html directly also works for the offline dashboard. No package installation or API key is needed for the public demonstration.

## Choose the right route

| | Saved Monday dashboard | LeadAtlas demonstration |
|---|---|---|
| Start | Herald College Kathmandu | Public Kathmandu test coordinate |
| Goal | Product matches, then distance | Demand or number of visits |
| Schedule | 09:00–12:00, 20 minutes per visit | 09:00–13:00, 10 minutes per visit by default |
| Example | 5 stops, 21 points, 14.45 km | 6 shops, 7.50 km in the recorded test |
| Data | Published supplier records and static road estimates | Mapped shops, illustrative hours and demand, fresh OSRM requests |

The two examples use different locations and assumptions. Comparing their distances does not measure an optimisation gain. Both estimate driving time without citywide live traffic.

1. **Explore the saved plan.** Use route replay, switch to all leads and filter by product category. Search the directory to inspect a supplier, opening hours and sources.
2. **Build a route.** Select **Open live planner**. Try the six-shop example or choose [data.csv](data.csv). Click a depot on the map, set the day and shift, then select **Optimise route**. Review the road server before approving transmission.
3. **Check access.** Inspect orange road offsets, shop entrances and narrow galis. A road match does not guarantee parking or vehicle clearance. The strict offset setting can omit distant matches.
4. **Test feedback.** Add a temporary delay or mark a shop blocked. Check the revised order and number of shops before exporting. Clearing the report triggers another calculation.
5. **Discover candidates.** Download the dashboard's wholesaler CSV and verify each entrance, demand and hours. Fill the missing fields before importing. Discovery never edits the saved plan.

## Data and operating limits

- The [wholesale lead file](wholesale-leads.csv) has six public-source leads across packaging, apparel and agricultural inputs. It includes supplier sales evidence, business addresses, published weekly hours, and map provenance. The Monday preset uses these six leads.
- The [supplier file](data.csv) has 105 records. The fixed dashboard has 100 with coordinates and weekly hours. The planner maps 103 records with coordinates and checks the selected day's hours separately. Missing demand switches the supplier layout to visit-count mode.
- The [driving matrix](driving-matrix.csv) contains all 10,000 directed supplier pairs. The [saved itinerary](route-data.js) includes both depot legs. The complete depot-to-supplier matrix and original exact-search script are absent, so the supplied checks establish schedule consistency, not global optimality.
- LeadAtlas limits the public demonstration endpoint to 20 stops. In supplier mode it shortlists up to 12 nearby eligible shops. Use a trusted OSRM service for larger runs.
- CSV parsing runs in the browser. The map requests tiles for the visible area. Road planning sends coordinates to the selected server. GPS requires permission and a secure context such as localhost or HTTPS. Avoid sending private customer or employee locations to demo services.
- The optional team relay stores reports temporarily in memory. Use one team and one dataset per instance. It has no individual accounts or persistent audit log. See [the operating guide](docs/planner.md) before a pilot.

## Documentation

- [Monday dashboard, data sources and attribution](docs/dashboard.md)
- [Planner guide, CSV fields, GPS, relay, traffic feed and algorithm](docs/planner.md)
- [OpenStreetMap importer and data validation](osm/README.md)
- [Testing, architecture and troubleshooting](docs/maintenance.md)
- [Pilot ideas, datasets and demo outline](docs/pilot.md)

## Verify a checkout

Run from the repository root with Node.js 22+ and Python 3.10+. The checks use built-in modules and work offline.

```sh
node test.js
node --test osm/wholesalers.test.js
python verify_data.py
```

Before merging changes, use a feature branch, run the checks and review the relevant browser flows. Keep private CSVs, GPS traces, credentials and generated exports out of Git.

Map and shop data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. See the [Leaflet licence](vendor/LEAFLET-LICENSE) and individual supplier sources before redistributing data.
