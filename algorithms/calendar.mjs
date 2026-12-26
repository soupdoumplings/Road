import { readFileSync } from "node:fs";
import { savedMonday } from "./directory.mjs";

export function nextRoutes(now = new Date()) {
  const plans = JSON.parse(readFileSync("datasets/week-routes.json", "utf8"));
  plans[1] = savedMonday();
  // Nepal has a fixed UTC+05:45 offset. After departure, start tomorrow.
  const local = new Date(now.getTime() + 345 * 60000);
  if (local.getUTCHours() >= 9) local.setUTCDate(local.getUTCDate() + 1);
  return Array.from({ length: 7 }, () => {
    const date = local.toISOString().slice(0, 10);
    const label = local.toLocaleDateString("en-US", {
      timeZone: "UTC",
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    const route = plans[local.getUTCDay()];
    local.setUTCDate(local.getUTCDate() + 1);
    return { ...route, date, label };
  });
}
