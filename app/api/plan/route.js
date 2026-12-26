import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

export const runtime = "nodejs";
export async function POST(req) {
  const fail = (error, status = 400) => Response.json({ error }, { status });
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return fail("Expected JSON.");
  if (
    req.headers.get("origin") &&
    new URL(req.headers.get("origin")).host !== req.headers.get("host")
  )
    return fail("Invalid origin.", 403);
  const data = await req.json().catch(() => null);
  if (
    !data ||
    (data.mode !== undefined &&
      !["distance", "score", "manual"].includes(data.mode)) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.date) ||
    !Array.isArray(data.ids) ||
    data.ids.length < 1 ||
    data.ids.length > 5 ||
    !data.ids.every(
      (id) => typeof id === "string" && /^[A-Z0-9-]{1,24}$/.test(id),
    )
  )
    return fail("Choose a date and one to five valid leads.");
  const venv = path.resolve(
    ".venv",
    process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
  );
  const python = existsSync(venv)
    ? venv
    : process.platform === "win32"
      ? "python"
      : "python3";
  try {
    const result = await new Promise((resolve, reject) => {
      const child = execFile(
        python,
        ["-X", "utf8", "scripts/plan_day.py"],
        { timeout: 52000, windowsHide: true },
        (err, stdout) => (err ? reject(err) : resolve(stdout)),
      );
      child.stdin.on("error", reject);
      child.stdin.end(
        JSON.stringify({ date: data.date, ids: data.ids, mode: data.mode }),
      );
    });
    const plan = JSON.parse(result);
    return plan.error ? fail(plan.error) : Response.json(plan);
  } catch {
    return fail(
      "Could not get road directions. Check the connection and Python installation, then retry. Your saved plan is unchanged.",
      502,
    );
  }
}
