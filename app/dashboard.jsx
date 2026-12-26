"use client";
import { dayDirections, legDirections } from "../lib/directions.mjs";
import { exportWeek } from "../lib/export.mjs";
import EditDay from "./edit-day";
import { datedWeek, sunday, shiftDay } from "../lib/dated-week.mjs";
import { useMemo, useState, useEffect } from "react";
import dynamic from "next/dynamic";
import Script from "next/script";
import {
  Route,
  Navigation,
  MapPin,
  Search,
  Download,
  ArrowUpRight,
  Store,
  Compass,
  CalendarDays,
  ChevronRight,
  Play,
  RefreshCw,
} from "lucide-react";
import { filterBusinesses, kind, time } from "../lib/filters.mjs";
const ValleyMap = dynamic(() => import("./valley-map"), {
  ssr: false,
  loading: () => <p>Loading map…</p>,
});
const views = [
  ["All leads", Store],
  ["7-day routes", CalendarDays],
  ["OSM search", Compass],
];
export default function Dashboard({
  directory,
  routes: templates,
  initialMode,
}) {
  const [mode, setMode] = useState(initialMode);
  const [allPins, showAll] = useState(true);
  const [day, setDay] = useState(new Date(templates[0].date).getUTCDay());
  const [first, setFirst] = useState(sunday(templates[0].date));
  const [editing, edit] = useState(false);
  const [edits, setEdits] = useState({});
  const [notice, setNotice] = useState("");
  const routes = useMemo(
    () => datedWeek(templates, first, edits),
    [templates, first, edits],
  );
  const original = useMemo(
    () => datedWeek(templates, first, {}),
    [templates, first],
  );
  const storageKey = "road:visits:v1";
  useEffect(() => {
    function load() {
      try {
        setEdits(JSON.parse(localStorage.getItem(storageKey) || "{}"));
      } catch {
        setNotice("Browser storage unavailable.");
      }
    }
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);
  function jump(date) {
    if (!date) return;
    setFirst(sunday(date));
    setDay(new Date(date).getUTCDay());
    select(null);
    play(0);
    setNotice("");
  }
  function commit(next) {
    const updated = { ...edits };
    if (next) updated[plan.date] = next;
    else delete updated[plan.date];
    try {
      if ((localStorage.getItem(storageKey) || "{}") !== JSON.stringify(edits))
        throw Error();
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {
      throw Error(
        "Could not save. Check browser storage and reload to see any changes from other tabs.",
      );
    }
    setEdits(updated);
    select(null);
    play(0);
    edit(false);
    showAll(false);
    setNotice(next ? "Saved in this browser" : "Original route restored");
  }
  const plan = routes[day];
  const assignment = useMemo(
    () =>
      new Map(
        routes.flatMap((p) =>
          p.schedule
            .slice(0, -1)
            .map((s, i) => [s.lead_id, p.label + " · Stop " + (i + 1)]),
        ),
      ),
    [routes],
  );
  const leadStatus = (r) =>
    assignment.get(r.lead_id) ||
    (r.precision !== "CSV pin"
      ? "Missing original coordinates"
      : !r.weekly_hours_local
        ? "Hours missing"
        : "Eligible · not scheduled this week");
  function saveWeek() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([exportWeek(routes)], { type: "text/csv;charset=utf-8" }),
    );
    link.download = "Road-" + routes[0].date + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  }
  const [q, search] = useState("");
  const [district, area] = useState("");
  const [product, category] = useState("");
  const [selected, select] = useState(null);
  const [osm, setOsm] = useState([]);
  const [status, message] = useState("");
  const [replay, play] = useState(0);
  const routing = mode === 1;
  const live = mode === 2;
  const rows = useMemo(
    () =>
      routing
        ? plan.schedule
        : filterBusinesses(live ? osm : directory, q, district, product),
    [mode, osm, q, district, product, directory, plan],
  );
  function clear() {
    select(null);
    search("");
    area("");
    category("");
  }
  async function lookup() {
    message("Searching…");
    try {
      const found = await window.RoadOSM.getWholesalers();
      setOsm(
        found.map((r) => ({
          ...r,
          lead_id: r.id,
          source: r.source_url,
          precision: r.pin_type,
          weekly_hours_local: r.osm_hours,
        })),
      );
      clear();
      message(found.length ? "" : "No named wholesalers found.");
    } catch {
      message("Search unavailable. Check your connection and try again.");
    }
  }
  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([window.RoadOSM.csv(rows)], { type: "text/csv;charset=utf-8" }),
    );
    link.download = "kathmandu-wholesalers.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  }
  return (
    <>
      <Script src="/osm/wholesalers.js" strategy="beforeInteractive" />
      <Script src="/map-data.js" strategy="beforeInteractive" />
      <header>
        <strong className="brand">
          <Route size={32} />
          Road
        </strong>
        <nav>
          {views.map(([label, Icon], i) => (
            <button
              key={i}
              aria-pressed={mode === i}
              onClick={() => {
                clear();
                play(0);
                setMode(i);
              }}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
        </nav>
        <a className="planner" href="/LeadAtlas.html">
          Live planner <ArrowUpRight size={16} />
        </a>
      </header>
      <main>
        <section className="intro">
          <div>
            <small>
              <MapPin size={14} /> KATHMANDU VALLEY
            </small>
            <h1>
              {routing
                ? plan.label + " · Morning route"
                : live
                  ? "Wholesale discovery"
                  : "Business map"}
            </h1>
            <p>
              {routing
                ? "Herald College · 9:00 AM Nepal time · 20 min per stop · Confirm holiday hours and traffic"
                : live
                  ? "Search OpenStreetMap for wholesalers. These results stay separate from your CSV."
                  : directory.length +
                    " businesses across 3 districts · 103 CSV pins · 1 business map · 1 approximate location"}
            </p>
          </div>
          {!mode && (
            <a
              className="primary"
              href="/data.csv"
              download="kathmandu_distributor_labels.csv"
            >
              <Download size={16} />
              Download CSV
            </a>
          )}
          {live && (
            <div className="actions">
              {osm.length > 0 && (
                <button onClick={download} disabled={!rows.length}>
                  <Download size={16} />
                  Export
                </button>
              )}
              <button
                className="primary"
                disabled={status === "Searching…"}
                onClick={lookup}
              >
                <RefreshCw size={15} />
                {osm.length ? "Refresh" : "Find wholesalers"}
              </button>
            </div>
          )}
          {routing && (
            <div className="actions">
              <button
                className="toggle-leads"
                aria-pressed={allPins}
                onClick={() => {
                  select(null);
                  play(0);
                  showAll(!allPins);
                }}
              >
                {allPins
                  ? "Route only"
                  : "Show all " + directory.length + " leads"}
              </button>
              <button onClick={saveWeek}>
                <Download size={16} />
                Week CSV
              </button>
              <button
                className="primary"
                onClick={() => {
                  select(null);
                  play((x) => x + 1);
                }}
              >
                <Play size={16} />
                Replay route
              </button>
            </div>
          )}
        </section>
        {routing && (
          <div className="week-controls">
            <div className="week-nav">
              <button
                aria-label="Previous week"
                onClick={() => jump(shiftDay(plan.date, -7))}
              >
                ‹
              </button>
              <label>
                Week of{" "}
                <input
                  aria-label="Choose a date"
                  type="date"
                  value={first}
                  onChange={(e) => jump(e.target.value)}
                />
              </label>
              <button
                aria-label="Next week"
                onClick={() => jump(shiftDay(plan.date, 7))}
              >
                ›
              </button>
              <button onClick={() => jump(templates[0].date)}>Upcoming</button>
            </div>
            <div className="week-nav">
              <span role="status">
                {notice ||
                  (edits[plan.date] ? "Custom route" : "Weekly template")}
              </span>
              <button className="primary" onClick={() => edit(true)}>
                Edit route
              </button>
            </div>
          </div>
        )}
        {editing && (
          <EditDay
            plan={plan}
            original={original[day]}
            custom={!!edits[plan.date]}
            directory={directory}
            assignment={assignment}
            commit={commit}
            cancel={() => edit(false)}
          />
        )}
        {routing && (
          <div className="days" aria-label="Seven upcoming mornings">
            {routes.map((route, i) => (
              <button
                key={route.date}
                aria-pressed={i === day}
                onClick={() => {
                  select(null);
                  play(0);
                  setDay(i);
                  setNotice("");
                }}
              >
                <span>
                  {route.label}
                  {edits[route.date] ? " •" : ""}
                </span>
                <small>{(route.total_meters / 1000).toFixed(2)} km</small>
              </button>
            ))}
          </div>
        )}
        <div className={routing ? "workspace week" : "workspace"}>
          <aside>
            {routing ? (
              <div className="stats">
                {[
                  ["Distance", (plan.total_meters / 1000).toFixed(2) + " km"],
                  ["Return", time(plan.return_time)],
                  ["Score", plan.total_points + " pts"],
                ].map(([k, v]) => (
                  <div key={k}>
                    {k}
                    <b>{v}</b>
                  </div>
                ))}
              </div>
            ) : (
              <div className="filters">
                <label>
                  <Search size={17} />
                  <input
                    type="search"
                    placeholder="Search name, ID or locality"
                    aria-label="Search businesses"
                    value={q}
                    onChange={(e) => {
                      search(e.target.value);
                      select(null);
                    }}
                  />
                </label>
                {!live && (
                  <div className="pair">
                    <select
                      aria-label="District"
                      value={district}
                      onChange={(e) => {
                        area(e.target.value);
                        select(null);
                      }}
                    >
                      <option value="">All districts</option>
                      {["Kathmandu", "Lalitpur", "Bhaktapur"].map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Product"
                      value={product}
                      onChange={(e) => {
                        category(e.target.value);
                        select(null);
                      }}
                    >
                      <option value="">All products</option>
                      <option>Packaging</option>
                      <option>Cleaning</option>
                    </select>
                  </div>
                )}
              </div>
            )}
            <div className="count" aria-live="polite">
              {routing
                ? allPins
                  ? rows.length -
                    1 +
                    " scheduled · " +
                    directory.length +
                    " leads on map"
                  : rows.length - 1 + " scheduled · Office round trip"
                : rows.length +
                  " of " +
                  (live ? osm : directory).length +
                  " businesses"}
              {(q || district || product) && (
                <button onClick={clear}>Clear filters</button>
              )}
            </div>
            <div className="list" key={routing ? plan.date : mode}>
              {live && status && <p role="status">{status}</p>}
              {!rows.length && !status && (
                <p>
                  {live && !osm.length
                    ? "Select Find wholesalers to load live pins."
                    : "No matches. Try clearing your filters."}
                </p>
              )}
              {routing && (
                <div className="day-directions">
                  <a
                    href={dayDirections(plan)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={
                      "Open full route in Google Maps for " + plan.label
                    }
                  >
                    <Navigation size={16} /> Full route in Google Maps{" "}
                    <ArrowUpRight size={15} />
                  </a>
                  <p>
                    {plan.sort_mode === "score"
                      ? "Score first"
                      : plan.sort_mode === "distance"
                        ? "Nearest to Herald first"
                        : "Manual order"}
                    {plan.order_adjusted &&
                      " · Order adjusted to fit visit hours and return time"}
                  </p>
                </div>
              )}
              {routing && (
                <button
                  className="office-row"
                  onClick={() => select(rows.at(-1))}
                >
                  <span className="number office">H</span>
                  <span>
                    <b>Herald College Kathmandu</b>
                    <em>Office · Depart {time(plan.departure)}</em>
                  </span>
                </button>
              )}
              {rows.map((r, i) => (
                <div
                  key={r.lead_id}
                  className={"entry " + (selected === r ? "active" : "")}
                >
                  <button
                    className="record"
                    onClick={() => select(selected === r ? null : r)}
                  >
                    {routing ? (
                      <span
                        className={
                          i === rows.length - 1 ? "number office" : "number"
                        }
                      >
                        {i === rows.length - 1 ? "H" : i + 1}
                      </span>
                    ) : (
                      <i className={kind(r)} />
                    )}
                    <span>
                      <b>
                        {routing && i === rows.length - 1
                          ? "Return to office"
                          : r.name}
                      </b>
                      <em>
                        {routing
                          ? time(r.start) +
                            " · " +
                            (r.wait
                              ? "Wait " + Math.round(r.wait / 60) + " min"
                              : i === rows.length - 1
                                ? "Herald College"
                                : "Leave " + time(r.finish))
                          : [
                              r.locality,
                              r.district,
                              r.precision === "Area only"
                                ? "Approximate"
                                : r.precision === "Business map"
                                  ? "Business map"
                                  : live
                                    ? "OSM"
                                    : r.product_categories?.replace("|", " + "),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                      </em>
                      {routing && i < rows.length - 1 && (
                        <em>
                          {r.score} pts
                          {r.office_meters != null &&
                            " / " +
                              (r.office_meters / 1000).toFixed(2) +
                              " km from Herald"}
                        </em>
                      )}
                    </span>
                    <ChevronRight size={16} />
                  </button>
                  {routing && (
                    <a
                      className="leg-directions"
                      href={legDirections(plan, i)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={
                        "Google Maps directions from " +
                        (i === 0 ? plan.depot : rows[i - 1]).name +
                        " to " +
                        r.name
                      }
                    >
                      <Navigation size={13} />{" "}
                      {i === 0 ? "Office" : "Stop " + i} →{" "}
                      {i === rows.length - 1 ? "Office" : "Stop " + (i + 1)} ·
                      Google Maps <ArrowUpRight size={13} />
                    </a>
                  )}
                  {selected === r && (
                    <div className="info">
                      {routing ? (
                        <>
                          <p>
                            Arrive {time(r.arrive)} ·{" "}
                            {(r.drive_meters / 1000).toFixed(2)} km
                          </p>
                          {i < rows.length - 1 && (
                            <p>
                              Visit {time(r.start)} – {time(r.finish)} · Open{" "}
                              {time(r.opening)} –{" "}
                              {r.closing >= 86340
                                ? "midnight"
                                : time(r.closing)}
                            </p>
                          )}
                          {r.offset > 15 && (
                            <p>
                              Road point is {r.offset} m from the business pin.
                              Check access.
                            </p>
                          )}
                          <details>
                            <summary>Driving directions</summary>
                            <ol>
                              {r.steps.map((s, j) => (
                                <li key={j}>
                                  {[s.type, s.modifier, s.name]
                                    .filter(Boolean)
                                    .join(" ")}{" "}
                                  · {Math.round(s.distance)} m
                                </li>
                              ))}
                            </ol>
                          </details>
                        </>
                      ) : (
                        <>
                          <p>
                            {!live && (
                              <strong>
                                {leadStatus(r)}
                                <br />
                              </strong>
                            )}
                            {r.lead_id} · {r.business_label || "OSM wholesale"}
                          </p>
                          <p>{r.weekly_hours_local || "Hours unavailable"}</p>
                          <p>{r.note || r.precision}</p>
                        </>
                      )}
                      <div className="links">
                        {r.source && (
                          <a href={r.source} target="_blank" rel="noreferrer">
                            Pin source ↗
                          </a>
                        )}
                        {r.hours_source_url && (
                          <a
                            href={r.hours_source_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Hours ↗
                          </a>
                        )}
                        {!routing && r.precision !== "Area only" && (
                          <a
                            href={
                              "https://www.google.com/maps/search/?api=1&query=" +
                              r.latitude +
                              "," +
                              r.longitude
                            }
                            target="_blank"
                            rel="noreferrer"
                          >
                            Maps ↗
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </aside>
          <section className="mapbox" aria-label="Interactive business map">
            <ValleyMap
              directory={directory}
              allPins={allPins}
              assignment={assignment}
              rows={rows}
              plan={plan}
              routing={routing}
              selected={selected}
              replay={replay}
              onPick={(r) => {
                select(r);
                document
                  .querySelectorAll(".record")
                  [rows.indexOf(r)]?.scrollIntoView({ block: "nearest" });
              }}
            />
            <div className="legend">
              {(routing
                ? [
                    ["route-dot", "Scheduled visit"],
                    ["office-dot", "Herald College office"],
                    ...(allPins
                      ? [
                          ["unknown", "Other leads"],
                          ["area", "Approximate"],
                        ]
                      : []),
                  ]
                : live
                  ? [["unknown", "OpenStreetMap candidates"]]
                  : [
                      ["office-dot", "Office"],
                      ["packaging", "Packaging"],
                      ["cleaning", "Cleaning"],
                      ["both", "Both"],
                      ["unknown", "Unclassified"],
                      ["area", "Approximate"],
                    ]
              ).map(([k, v]) => (
                <span key={k}>
                  <i className={k} />
                  {v}
                </span>
              ))}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
