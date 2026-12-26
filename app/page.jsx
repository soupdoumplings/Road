import { loadDirectory, savedMonday } from "../algorithms/directory.mjs";
import Dashboard from "./dashboard";
export default function Page() {
  return <Dashboard directory={loadDirectory()} plan={savedMonday()} />;
}
