#!/usr/bin/env python3
"""Tiny static server with no-store headers, so the preview never shows
stale JS after an update (that is what made the canvas black once)."""
import http.server
import socketserver
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True


with Server(('0.0.0.0', PORT), Handler) as httpd:
    print(f'serving on 0.0.0.0:{PORT} (no-store)')
    httpd.serve_forever()
