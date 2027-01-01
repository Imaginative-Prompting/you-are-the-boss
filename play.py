"""Starts a small web server for the three games, each in two versions, on this computer only: python3 play.py

Python's own "python3 -m http.server" lets only five connections wait at once. These games ask for
many files in the same moment, so some of them can get lost and a game doesn't start. This one lets 256 wait.
"""
import functools
import http.server
import os
import sys

GAMES = [("END TASK, cleaned up", "end-task/cleaned-up"),
         ("END TASK, 30 minutes", "end-task/30-minutes"),
         ("FINAL NOTICE, cleaned up", "final-notice/cleaned-up"),
         ("FINAL NOTICE, 30 minutes", "final-notice/30-minutes"),
         ("OVERCLOCKED, cleaned up", "overclocked/cleaned-up"),
         ("OVERCLOCKED, 30 minutes", "overclocked/30-minutes")]


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256
    daemon_threads = True


class Files(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript",
                      ".json": "application/json", ".wasm": "application/wasm", ".woff2": "font/woff2"}

    def log_message(self, *args):
        pass


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
here = os.path.dirname(os.path.abspath(__file__))
with Server(("127.0.0.1", port), functools.partial(Files, directory=here)) as server:
    print("Open one of these in your browser. Stop with Ctrl+C.\n")
    for name, folder in GAMES:
        print(f"  {name:26} http://localhost:{port}/{folder}/")
    sys.stdout.flush()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
