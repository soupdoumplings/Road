"""Evaluate one proposed day using the definitions in the trusted local notebook."""
import contextlib
from datetime import date
import io
import json
from pathlib import Path
import sys

def calculate(request):
    notebook = json.loads(Path("algorithms/HeraldRoutes.ipynb").read_text(encoding="utf8"))
    state = {}
    with contextlib.redirect_stdout(io.StringIO()):
        for cell in notebook["cells"]:
            if "planner" in cell["metadata"].get("tags", []):
                exec(compile("".join(cell["source"]), "HeraldRoutes.ipynb", "exec"), state)
    day = date.fromisoformat(request["date"]).isoweekday() % 7
    order = request["ids"]
    if not all(k in state["shops"] for k in order):
        raise ValueError("Each visit needs a confirmed CSV pin and weekly hours.")
    return state["itinerary"](day, order, refresh=True, mode=request.get("mode", "distance"))

if __name__ == "__main__":
    try:
        print(json.dumps(calculate(json.load(sys.stdin))))
    except ValueError as exc:
        print(json.dumps({"error": str(exc)}))
    except AssertionError:
        print(json.dumps({"error": "Road directions do not match these business pins. Try another stop."}))
