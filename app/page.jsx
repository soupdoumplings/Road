import { loadDirectory } from "../algorithms/directory.mjs";
import { nextRoutes } from "../algorithms/calendar.mjs";
import Dashboard from "./dashboard";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }) {
  const params = await searchParams;
  return (
    <Dashboard
      directory={loadDirectory()}
      routes={nextRoutes()}
      initialMode={params.view === "week" ? 1 : 0}
    />
  );
}
