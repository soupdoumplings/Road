"""Optional single-team report relay. Run next to LeadAtlas.html on localhost."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from datetime import datetime, timezone
from pathlib import Path
import json
import mimetypes
import os
import secrets
import threading
import time

ROOT = Path(__file__).resolve().parent
PUBLIC_FILES = {
    "/index.html",
    "/dashboard.css",
    "/dashboard.js",
    "/favicon.svg",
    "/map-data.js",
    "/route-data.js",
    "/osm/wholesalers.js",
    "/vendor/leaflet.js",
    "/vendor/leaflet.css",
    "/vendor/LEAFLET-LICENSE",
    "/data.csv",
    "/wholesale-leads.csv",
}
TOKEN = os.environ.get("LEADATLAS_TOKEN") or secrets.token_urlsafe(24)
REPORTS = {}
LOCK = threading.Lock()


class Handler(BaseHTTPRequestHandler):
    def send_bytes(self, status, body=b"", mime="application/json"):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(body)

    def allowed(self):
        return secrets.compare_digest(self.headers.get("Authorization", "").encode(),
                                      ("Bearer " + TOKEN).encode())

    def do_GET(self):
        if self.path in ("/", "/LeadAtlas.html"):
            return self.send_bytes(200, (ROOT / "LeadAtlas.html").read_bytes(),
                                   "text/html; charset=utf-8")
        if self.path in PUBLIC_FILES:
            mime = mimetypes.guess_type(self.path)[0] or "application/octet-stream"
            return self.send_bytes(200, (ROOT / self.path[1:]).read_bytes(), mime)
        if self.path != "/reports":
            return self.send_bytes(404)
        if not self.allowed():
            return self.send_bytes(401)
        with LOCK:
            active = [r for expiry, r in REPORTS.values() if expiry > time.time()]
        self.send_bytes(200, json.dumps({"reports": active}).encode())

    def do_POST(self):
        if self.path != "/reports":
            return self.send_bytes(404)
        if not self.allowed():
            return self.send_bytes(401)
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if not 1 <= n <= 1024:
                raise ValueError
            obj = json.loads(self.rfile.read(n))
            site, action = obj["site"], obj["action"]
            if not isinstance(site, str) or not 0 < len(site.strip()) <= 100:
                raise ValueError
            if action not in ("clear", "blocked", "closed", "5", "10", "20"):
                raise ValueError
        except (ValueError, KeyError, TypeError):
            return self.send_bytes(400)
        with LOCK:
            for k in list(REPORTS):
                if REPORTS[k][0] <= time.time():
                    del REPORTS[k]
            if action == "clear":
                REPORTS.pop(site, None)
            elif len(REPORTS) >= 1000 and site not in REPORTS:
                return self.send_bytes(429)
            else:
                REPORTS[site] = (time.time()+900, dict(site=site,
                    blocked=action in ("blocked", "closed"),
                    delay=int(action) if action.isdigit() else 0,
                    at=datetime.now(timezone.utc).isoformat()))
        self.send_bytes(200, b'{"ok":true}')

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8765), Handler) as server:
        print("Open http://127.0.0.1:8765 and enter this temporary team token:", TOKEN, flush=True)
        server.serve_forever()
