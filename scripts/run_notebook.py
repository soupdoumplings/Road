"""Run the project's trusted Python notebook without requiring Jupyter."""
import json
import os
from pathlib import Path

if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parents[1])
    notebook = Path("algorithms/HeraldRoutes.ipynb")
    state = {"__name__": "__main__"}
    for number, cell in enumerate(json.loads(notebook.read_text(encoding="utf8"))["cells"], 1):
        if cell["cell_type"] == "code":
            source = "".join(cell["source"])
            exec(compile(source, f"{notebook} cell {number}", "exec"), state)
