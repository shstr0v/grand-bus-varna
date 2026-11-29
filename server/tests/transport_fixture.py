"""Локален източник за проверка на транспортното прокси."""

import json
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class Handler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        if "delayed" in self.path:
            time.sleep(18)
        self.send_response(503 if "unavailable" in self.path else 200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Set-Cookie", "external=1")
        self.end_headers()
        payload = {"path": self.path, "cookie": self.headers.get("Cookie"), "auth": self.headers.get("Authorization")}
        self.wfile.write(json.dumps(payload).encode())


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8001), Handler).serve_forever()
