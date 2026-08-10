#!/usr/bin/env python3
"""Servidor de desenvolvimento local — Sininhos Oportunos. Serve a raiz do projeto sem cache."""
import http.server, socketserver, os, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8120
class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, max-age=0'); super().end_headers()
    def log_message(self, *a): pass
with socketserver.TCPServer(('', PORT), Handler) as httpd:
    print(f'Sininhos Oportunos — dev em http://localhost:{PORT}'); httpd.serve_forever()
