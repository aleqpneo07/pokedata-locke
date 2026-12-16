"""Lightweight static server for PokéData."""

from __future__ import annotations

import functools
import http.server
import socketserver
from pathlib import Path

PORT = 8765
ROOT = Path(__file__).parent.resolve()


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".svg": "image/svg+xml",
    }

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


class ReusableTCPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True


def main() -> None:
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    with ReusableTCPServer(("127.0.0.1", PORT), handler) as httpd:
        print(f"PokéData server running at http://127.0.0.1:{PORT}")
        httpd.serve_forever()


if __name__ == "__main__":
    main()
