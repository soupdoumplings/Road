"use client";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { coords, kind } from "../lib/filters.mjs";

export default function ValleyMap({
  directory,
  allPins,
  assignment,
  rows,
  plan,
  routing,
  selected,
  onPick,
  replay,
}) {
  const host = useRef(null),
    map = useRef(null),
    pins = useRef(new Map()),
    pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  });
  useEffect(() => {
    const m = (map.current = L.map(host.current, {
      minZoom: 8,
      zoomSnap: 0.25,
      maxZoom: 19,
      scrollWheelZoom: false,
      attributionControl: false,
    }));
    L.control
      .attribution({ prefix: false })
      .addAttribution(
        '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>',
      )
      .addTo(m);
    m.createPane("offline").style.zIndex = 300;
    const canvas = L.canvas({ padding: 0.4, pane: "offline" });
    for (const [key, color, weight] of [
      ["water", "#95cbdc", 3],
      ["residential", "#fff", 1.3],
      ["minor", "#fff", 2],
      ["major", "#d2cdb3", 4],
      ["major", "#fff8d4", 2.7],
    ]) {
      L.polyline(window.ROAD_BASE_MAP?.[key] || [], {
        renderer: canvas,
        pane: "offline",
        color,
        weight,
        interactive: false,
      }).addTo(m);
    }
    for (const [name, lat, lng] of [
      ["Kathmandu", 27.704, 85.314],
      ["Patan", 27.668, 85.325],
      ["Bhaktapur", 27.672, 85.429],
      ["Kirtipur", 27.678, 85.276],
      ["Boudha", 27.722, 85.361],
      ["Tokha", 27.759, 85.328],
    ]) {
      L.marker([lat, lng], {
        icon: L.divIcon({ className: "town", html: name, iconSize: [96, 20] }),
        keyboard: false,
        interactive: false,
        zIndexOffset: -999,
      }).addTo(m);
    }
    m.createPane("streets").style.zIndex = 350;
    const streets = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      { maxZoom: 19, pane: "streets" },
    );
    L.control
      .layers(null, { "Street tiles (online)": streets }, { collapsed: false })
      .addTo(m);
    const watcher = new ResizeObserver(() => m.invalidateSize());
    watcher.observe(host.current);
    return () => {
      watcher.disconnect();
      m.remove();
    };
  }, []);
  useEffect(() => {
    const m = map.current,
      layer = L.layerGroup().addTo(m);
    pins.current = new Map();
    if (routing)
      L.polyline(plan.geometry, {
        color: "#11694e",
        weight: 5,
        interactive: false,
      }).addTo(layer);
    const office = plan.depot;
    const context =
      routing && allPins
        ? directory.filter((r) => !rows.some((s) => s.lead_id === r.lead_id))
        : [];
    for (const lead of context) {
      const el = document.createElement("div");
      el.textContent = [
        lead.name,
        lead.locality,
        lead.precision === "Area only"
          ? "Approximate area only"
          : assignment.get(lead.lead_id) || "Outside this week's schedule",
      ].join(" · ");
      L.marker(coords(lead), {
        icon: L.divIcon({
          className:
            "pin other " + (kind(lead) === "area" ? "area" : "unknown"),
          html: "",
          iconSize: [12, 12],
        }),
        title: lead.name,
        alt: lead.name,
        zIndexOffset: -500,
      })
        .bindPopup(el)
        .addTo(layer);
    }
    if (!routing) {
      L.marker(coords(office), {
        icon: L.divIcon({
          className: "pin stop office",
          html: "H",
          iconSize: [30, 30],
        }),
        title: office.name,
        zIndexOffset: 500,
      })
        .bindPopup("Herald College Kathmandu · Sales office")
        .addTo(layer);
    }
    rows.forEach((row, i) => {
      const label = routing ? (i === rows.length - 1 ? "H" : i + 1) : "";
      const icon = L.divIcon({
        className:
          "pin " +
          (routing
            ? i === rows.length - 1
              ? "stop office"
              : "stop"
            : kind(row)),
        html: String(label),
        iconSize: routing ? [30, 30] : [15, 15],
      });
      const marker = L.marker(coords(row), {
        icon,
        zIndexOffset: routing ? 500 : 0,
        title: row.name,
        alt: row.name,
        riseOnHover: true,
      }).addTo(layer);
      const content = document.createElement("div");
      content.textContent = [
        routing && i === rows.length - 1
          ? "Herald College Kathmandu · Office · Start and return"
          : row.name,
        row.locality,
        row.precision === "Area only" ? "Approximate area only" : row.precision,
      ]
        .filter(Boolean)
        .join(" · ");
      marker
        .bindPopup(content, { autoPan: false })
        .on("click", () => pick.current(row));
      pins.current.set(row, marker);
    });
    // Offset overlapping badges in screen pixels. Marker coordinates stay fixed.
    const leaders = L.layerGroup().addTo(layer);
    function separateLabels() {
      if (!routing) return;
      leaders.clearLayers();
      const occupied = [];
      for (const row of [...rows].reverse()) {
        const marker = pins.current.get(row);
        const origin = m.latLngToLayerPoint(marker.getLatLng());
        let target = origin;
        const free = (p) =>
          occupied.every((other) => other.distanceTo(p) >= 35);
        if (!free(origin)) {
          outer: for (const radius of [40, 58, 80, 110]) {
            for (let j = 0; j < 16; j++) {
              const angle = (j * Math.PI) / 8;
              const candidate = origin.add(
                L.point(
                  Math.cos(angle) * radius,
                  Math.sin(angle) * radius,
                ).round(),
              );
              if (free(candidate)) {
                target = candidate;
                break outer;
              }
            }
          }
          L.polyline([marker.getLatLng(), m.layerPointToLatLng(target)], {
            weight: 2,
            color: "#17483e",
            interactive: false,
          }).addTo(leaders);
          L.circleMarker(marker.getLatLng(), {
            radius: 3,
            color: "#fff",
            weight: 1,
            fillColor: "#17483e",
            fillOpacity: 1,
            interactive: false,
          }).addTo(leaders);
        }
        const offset = target.subtract(origin);
        const element = marker.getElement();
        element.style.marginLeft = offset.x - 15 + "px";
        element.style.marginTop = offset.y - 15 + "px";
        occupied.push(target);
      }
    }
    const fit = () =>
      m.fitBounds(
        routing
          ? [...plan.geometry, ...context.map(coords)]
          : (rows.length ? rows : plan.schedule).map(coords),
        { padding: [35, 35], maxZoom: 15, animate: false },
      );
    const reset = new L.Control({ position: "topleft" });
    reset.onAdd = () => {
      const button = L.DomUtil.create("button", "fit");
      button.title = "Fit all pins";
      button.textContent = "Fit";
      L.DomEvent.disableClickPropagation(button);
      button.onclick = fit;
      return button;
    };
    m.on("resize", fit);
    reset.addTo(m);
    fit();
    separateLabels();
    m.on("zoomend", separateLabels);
    return () => {
      m.off("zoomend", separateLabels);
      m.off("resize", fit);
      reset.remove();
      layer.remove();
    };
  }, [rows, routing, plan, directory, allPins, assignment]);
  useEffect(() => {
    const m = map.current;
    if (selected) {
      m.setView(coords(selected), Math.max(15, m.getZoom()), {
        animate: false,
      });
      pins.current.get(selected)?.openPopup();
    } else m.closePopup();
  }, [selected]);
  useEffect(() => {
    if (!routing || !replay) return;
    const m = map.current;
    m.fitBounds(plan.geometry, { padding: [36, 36], animate: false });
    const dot = L.circleMarker(plan.geometry[0], {
      radius: 8,
      color: "#fff",
      fillColor: "#ef762b",
      fillOpacity: 1,
    }).addTo(m);
    let frame;
    const start = performance.now();
    function tick(now) {
      const progress = Math.max(0, Math.min(1, (now - start) / 8500));
      dot.setLatLng(
        plan.geometry[Math.floor(progress * (plan.geometry.length - 1))],
      );
      if (progress < 1) frame = requestAnimationFrame(tick);
      else dot.remove();
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      dot.remove();
    };
  }, [replay, routing, plan]);
  return <div className="map" ref={host} />;
}
