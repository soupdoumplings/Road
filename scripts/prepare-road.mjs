import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const windows = process.platform === "win32";
const venv = resolve(".venv", windows ? "Scripts/python.exe" : "bin/python");
const python = existsSync(venv) ? venv : windows ? "python" : "python3";

function run(command, args, hint) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error || result.status !== 0) {
    console.error(result.error?.message ?? hint);
    process.exit(result.status || 1);
  }
}

if (!existsSync("node_modules/next/package.json")) {
  console.log("Installing Road dependencies...");
  run(process.execPath, [process.env.npm_execpath, "install", "--frozen-lockfile"],
    "Dependency installation failed.");
}

console.log("Calculating seven days of routes from HeraldRoutes.ipynb...");
run(python, ["-X", "utf8", "scripts/run_notebook.py"],
  "Route planning failed. Check Python 3.10+, the dataset and road access.");
await import("./assets.mjs");
console.log("Routes and dashboard assets ready.");
