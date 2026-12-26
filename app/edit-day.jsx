"use client";
import { useRef, useEffect, useState } from "react";
import { ArrowUp, ArrowDown, Trash2, Plus, X } from "lucide-react";
export default function EditDay({
  plan,
  directory,
  assignment,
  commit,
  cancel,
  custom,
  original,
}) {
  const dialog = useRef(null);
  const [ids, setIds] = useState(() =>
    plan.schedule.slice(0, -1).map((r) => r.lead_id),
  );
  const [mode, setMode] = useState(plan.sort_mode || "distance");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const options = directory
    .filter((r) => r.precision === "CSV pin" && r.weekly_hours_local)
    .sort((a, b) => a.name.localeCompare(b.name));
  const usedElsewhere = (id) =>
    assignment.has(id) && !plan.schedule.some((s) => s.lead_id === id);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  function change(next) {
    setIds(next);
    setError("");
  }
  function move(i, j) {
    const next = [...ids];
    [next[i], next[j]] = [next[j], next[i]];
    change(next);
  }
  async function save() {
    setBusy(true);
    setError("");
    try {
      if (ids.some(usedElsewhere) || new Set(ids).size !== ids.length)
        throw Error("Each business can be visited only once per week.");
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: plan.date, ids, mode }),
      });
      const result = await res.json();
      if (!res.ok) throw Error(result.error || "Could not update this route.");
      commit(result);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      className="edit-day"
      ref={dialog}
      aria-labelledby="edit-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) cancel();
      }}
    >
      <div className="edit-head">
        <h2 id="edit-title">Edit {plan.label}</h2>
        <button aria-label="Close editor" disabled={busy} onClick={cancel}>
          <X size={19} />
        </button>
      </div>
      <p>Herald College → 1–5 visits → Herald College</p>
      <p>Depart 9 AM · 20 min per visit · Return by 11:50 AM</p>
      <fieldset disabled={busy}>
        <label>
          Visit order
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              setError("");
            }}
          >
            <option value="distance">Nearest to farthest from Herald</option>
            <option value="score">Highest score, then nearest to Herald</option>
            <option value="manual">Manual order</option>
          </select>
        </label>
        {mode !== "manual" && (
          <p>
            Saving sorts these stops automatically, adjusting for opening hours
            and the return deadline.
          </p>
        )}
        {ids.map((id, i) => (
          <div className="edit-row" key={i}>
            <strong>{i + 1}</strong>
            <select
              aria-label={"Business at stop " + (i + 1)}
              value={id}
              onChange={(e) =>
                change(ids.map((x, j) => (j === i ? e.target.value : x)))
              }
            >
              <option value="">Choose a business</option>
              {options.map((r) => (
                <option
                  key={r.lead_id}
                  disabled={
                    usedElsewhere(r.lead_id) ||
                    (id !== r.lead_id && ids.includes(r.lead_id))
                  }
                  value={r.lead_id}
                >
                  {r.name} · {r.locality}
                  {usedElsewhere(r.lead_id)
                    ? " · " + assignment.get(r.lead_id)
                    : ""}
                </option>
              ))}
            </select>
            {mode === "manual" && (
              <>
                <button
                  aria-label={"Move stop " + (i + 1) + " up"}
                  disabled={!i}
                  onClick={() => move(i, i - 1)}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  aria-label={"Move stop " + (i + 1) + " down"}
                  disabled={i === ids.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  <ArrowDown size={16} />
                </button>
              </>
            )}
            <button
              aria-label={"Remove stop " + (i + 1)}
              disabled={ids.length === 1}
              onClick={() => change(ids.filter((_, j) => j !== i))}
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
        {ids.length < 5 && (
          <button onClick={() => change([...ids, ""])}>
            <Plus size={15} />
            Add visit
          </button>
        )}
      </fieldset>
      <p>
        Choose businesses with listed hours and pins. Visits already planned for
        another day are unavailable. Saving checks the route with OSRM and
        stores it in this browser.
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="edit-actions">
        {custom && (
          <button
            disabled={busy}
            onClick={() => {
              if (
                original.schedule
                  .slice(0, -1)
                  .some((r) => usedElsewhere(r.lead_id))
              )
                return setError(
                  "An original stop is on another day. Remove it there first.",
                );
              try {
                commit(null);
              } catch (e) {
                setError(e.message);
              }
            }}
          >
            Restore original
          </button>
        )}
        <button disabled={busy} onClick={cancel}>
          Cancel
        </button>
        <button
          className="primary"
          disabled={busy || ids.includes("")}
          onClick={save}
        >
          {busy ? "Checking roads…" : "Save route"}
        </button>
      </div>
    </dialog>
  );
}
