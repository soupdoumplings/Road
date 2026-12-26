# Nepal pilot and lead profiling

Start by interviewing small and medium FMCG distributors in Kathmandu Valley. A distributor is the potential paying customer. Kirana shops, minimarts and supermarkets are candidate visits. Validate this target with five interviews before fixing prices. Ask for current dispatch practices, missed visits, average travel cost, software in use and willingness to run an authorised pilot. Beverage distribution, pharmacy supply and recurring deliveries are possible later segments.

For the first pilot, compare one salesperson's planned and actual travel time, visits completed, successful orders and gross margin. Record delays and failed access separately. Verify one-way streets, narrow galis, vehicle width, stopping locations, stairs and foot-only approaches by vehicle type. Missing road tags mean access is unknown. Allow drivers to report corrections before turning any observation into a routing rule.

| Stage | Proposed approach | Evidence needed |
|---|---|---|
| Current | Demand as visit reward | A reliable demand field |
| First pilot | Weighted demand and product fit, with weights summing to one | Distributor priorities and product categories |
| Repeat orders | Recency, frequency and monetary value, plus festival seasonality | Dated orders spanning comparable periods |
| Location analysis | DBSCAN to find dense retailer groups | Verified map pins and road access |
| Prediction | Compare CatBoost or XGBoost with simple scoring | Labelled outcomes and a later, held-out evaluation period |

Keep customer value separate from travel cost to avoid penalising remote shops twice. Synthetic data is useful for pipeline tests. It cannot validate Nepalese conversion rates.

## Data and integration shortlist

| Use | Start with | Limits and alternatives |
|---|---|---|
| Customer profiling | [UCI Wholesale Customers](https://archive.ics.uci.edu/dataset/292/wholesale+customers) and [Online Retail](https://archive.ics.uci.edu/dataset/352/online+retail) | Benchmark data from other markets. Check attribution and licences. |
| Distribution examples | [DataCo](https://www.kaggle.com/datasets/shashwatwork/dataco-smart-supply-chain-for-big-data-analysis), [FMCG](https://www.kaggle.com/search?q=FMCG+sales+dataset), [distributor sales](https://www.kaggle.com/search?q=distributor+sales+dataset) | Review each dataset before reuse. |
| Nepal roads and shops | [Geofabrik Nepal](https://download.geofabrik.de/asia/nepal.html), [Overpass Turbo](https://overpass-turbo.eu/), [OSM changes](https://planet.openstreetmap.org/replication/) | Map edits provide no real-time traffic signal. Use your own backend for production queries. |
| Nepal context | [Open Data Nepal](https://opendatanepal.com/), [NSO](https://nsonepal.gov.np/), [HDX](https://data.humdata.org/group/npl) | Verify freshness and geographic coverage. |
| Routing tests | [Solomon](https://www.sintef.no/projectweb/top/vrptw/solomon-benchmark/), [CVRPLIB](http://vrp.atd-lab.inf.puc-rio.br/index.php/en/) | Compare only equivalent rules and objectives. |
| Alerts and weather | [DoR NAVIGATE](https://navigate.dor.gov.np/), [NepTrack](https://neptrack.com/highway-updates), [Open-Meteo](https://open-meteo.com/en/pricing) | Check API permissions. Open-Meteo's free hosted tier excludes commercial use. |
| Alternative providers | [Google Places](https://developers.google.com/maps/documentation/places/web-service/overview), [Routes](https://developers.google.com/maps/documentation/routes), [Mapbox](https://www.mapbox.com/traffic-data), [TomTom](https://developer.tomtom.com/routing-api/documentation/tomtom-maps/v1/routing-service) | Test local coverage and pricing before integration. |
| Authorised business feeds | [ERPNext via Frappe](https://docs.frappe.io/framework/user/en/api/rest), [WooCommerce](https://woocommerce.github.io/woocommerce-rest-api-docs/), [Traccar](https://www.traccar.org/api-reference/) | Requires a participating business and permission to access orders or GPS. |

**Privacy and deployment.** Keep private customer files, employee locations and keys out of Git. The app parses CSV locally. Road mode transmits coordinates to the selected server. Use public demonstration points only with the OSRM demo. Map tiles reveal the viewed area. Follow [OSM attribution and ODbL](https://www.openstreetmap.org/copyright), [tile policy](https://operations.osmfoundation.org/policies/tiles/) and [Overpass guidance](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html). Verify individual data and software terms and hackathon ownership conditions before commercial deployment.

**Next build.** Add a Nepal-specific routing service, authenticated FastAPI endpoints, PostgreSQL/PostGIS and queued jobs with Redis and Celery if the pilot needs them. Test event-driven replanning on missed visits, orders and confirmed closures. Add multi-agent assignment only after validating one route. Agree on consent, retention and tenant isolation before collecting GPS traces.

## Three-minute demo

Spend 30 seconds describing the distributor's problem, 45 explaining the calculation, 60 running the CSV and road tests, 30 comparing the demand improvement and travel cost, and 15 identifying team contributions. Reserve two minutes for questions. Prepare evidence for problem fit, technical correctness, usability and teamwork. Keep the browser's saved example available if the live service fails.

Use a separate feature branch for each change, run tests and request review before merging into main.
