"""Local dev server for the prototype: like `python3 -m http.server`, but tells the browser not to cache,
so edited JS/CSS and newly dropped-in art (assets/...) show up on a normal refresh.
Run:  python3 serve.py          then open http://localhost:5173
"""
import http.server, socketserver, sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5173

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        super().end_headers()
    def log_message(self, *a):
        pass

socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(('', PORT), NoCache) as httpd:
    print(f'Serving on http://localhost:{PORT}')
    httpd.serve_forever()
