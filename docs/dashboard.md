# Monday dashboard

Road is a single-page dashboard for a Monday sales route in the Kathmandu Valley. Open [`index.html`](../index.html) in a browser. The local files include the interactive map, routing data, and Leaflet, so the dashboard works without an API key or a network connection. The external directions and source links require internet access.

## Monday plan

- **Depot** Herald College Kathmandu on Naxal Bhagawati Marga. The mapped campus location is at 27.71226, 85.33090.
- **Schedule** Depart at 9:00 AM Nepal time, visit up to five businesses for 20 minutes each, and return by noon.
- **Objective** Maximize product-match points, then minimize total road distance. Each matched category earns three points. Lead ID order breaks an exact distance tie. Weekly demand is unavailable.
- **Result** Five stops, 21 product-match points, 14.45 km, and a return at approximately 11:29:46 AM. The schedule includes the wait for Brand and Box to open at 10:00 AM.

The route was selected with an exact search over the directional driving matrix. The search propagated arrival, waiting, and visit times against Monday business hours, counted both depot legs, and checked the noon deadline. OSRM directions returned the road geometry and turn instructions for the six selected legs. The directions output matches the corresponding matrix times and distances.

## Data

- [`data.csv`](../data.csv) contains 105 public business records. The dashboard uses the 100 with a published location and weekly hours. Individual sources are in the CSV.
- [`driving-matrix.csv`](../driving-matrix.csv) contains 10,000 directional matrix entries for the 100 leads, in meters and seconds. The six selected route legs, including travel to and from the depot, are saved with their schedule and geometry in [`route-data.js`](../route-data.js).
- Driving estimates use static car routing and exclude live traffic. Published hours can change and may differ on holidays. Confirm hours and vehicle access before departure.

## Sources

- [Herald College Kathmandu contact page](https://heraldcollege.edu.np/contact-us/) and [campus map location](https://mapcarta.com/N9450088723)
- [FOSSGIS OpenStreetMap routing service](https://routing.openstreetmap.de/about.html)
- Local road and river map from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licensed under the Open Database License
- [Leaflet](https://leafletjs.com/), included with its [license](../vendor/LEAFLET-LICENSE)

## Find additional wholesalers

Open the **Kathmandu Valley wholesalers** panel below the lead directory and select **Find wholesalers**. This optional action sends a fixed search rectangle to the OpenStreetMap Overpass API. It requires internet access and sends no device location or customer data. Review each source link or download the results as a separate CSV. Coverage is approximate and the candidates have no verified Monday schedule or driving matrix. The saved route and original directory stay unchanged.

See the [OSM guide](../osm/README.md) for the command-line alternative. Run `node --test osm/wholesalers.test.js` for offline checks.
