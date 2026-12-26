"use client";
import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Script from "next/script";
import {
  Route,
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
import { filterBusinesses, kind, time } from "../algorithms/filters.mjs";
const ValleyMap = dynamic(() => import("./valley-map"), {
  ssr: false,
  loading: () => <p>Loading map…</p>,
});
const views = [
  ["Businesses", Store],
  ["Monday route", CalendarDays],
  ["OSM search", Compass],
];
export default function Dashboard({ directory, plan }) {
  const [mode, setMode] = useState(0);
  const [q, search] = useState("");
  const [district, area] = useState("");
  const [product, category] = useState("");
  const [selected, select] = useState(null);
  const [osm, setOsm] = useState([]);
  const [status, message] = useState("");
  const [replay, play] = useState(0);
  const monday = mode === 1;
  const live = mode === 2;
  const rows = useMemo(
    () =>
      monday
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
              {monday
                ? "Monday itinerary"
                : live
                  ? "Wholesale discovery"
                  : "Business map"}
            </h1>
            <p>
              {monday
                ? "Saved route from Herald College · 9:00 AM departure · 20 min per stop"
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
          {monday && (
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
          )}
        </section>
        <div className="workspace">
          <aside>
            {monday ? (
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
              {monday
                ? "5 visits · Return to depot"
                : rows.length +
                  " of " +
                  (live ? osm : directory).length +
                  " businesses"}
              {(q || district || product) && (
                <button onClick={clear}>Clear filters</button>
              )}
            </div>
            <div className="list">
              {live && status && <p role="status">{status}</p>}
              {!rows.length && !status && (
                <p>
                  {live && !osm.length
                    ? "Select Find wholesalers to load live pins."
                    : "No matches. Try clearing your filters."}
                </p>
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
                    {monday ? (
                      <span className="number">{i === 5 ? "D" : i + 1}</span>
                    ) : (
                      <i className={kind(r)} />
                    )}
                    <span>
                      <b>{r.name}</b>
                      <em>
                        {monday
                          ? time(r.start) +
                            " · " +
                            (r.wait
                              ? "Wait " + Math.round(r.wait / 60) + " min"
                              : i === 5
                                ? "Return"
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
                    </span>
                    <ChevronRight size={16} />
                  </button>
                  {selected === r && (
                    <div className="info">
                      {monday ? (
                        <>
                          <p>
                            Arrive {time(r.arrive)} ·{" "}
                            {(r.drive_meters / 1000).toFixed(2)} km
                          </p>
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
                        {r.precision !== "Area only" && (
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
              rows={rows}
              plan={plan}
              monday={monday}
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
              {(monday
                ? [["both", "Saved route"]]
                : live
                  ? [["unknown", "OpenStreetMap candidates"]]
                  : [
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
