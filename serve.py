"""Local dev server for public/ that disables browser caching, so edits show up on a normal refresh.

questions.js is rebuilt from questions/*.md on every request, so editing the questions
only needs a page refresh.
"""
import functools
import http.server
import sys
from pathlib import Path

from build import build

PUBLIC_DIR = Path(__file__).parent / "public"
DEFAULT_PORT = 8080
QUESTIONS_PATH = "/questions.js"


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split("?")[0] == QUESTIONS_PATH:
            build()
        super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PORT
    handler = functools.partial(NoCacheHandler, directory=PUBLIC_DIR)
    print(f"Serving {PUBLIC_DIR} at http://localhost:{port}")
    http.server.ThreadingHTTPServer(("", port), handler).serve_forever()
