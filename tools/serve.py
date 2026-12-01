# -*- coding: utf-8 -*-
"""Preview server. Like `python -m http.server`, plus:
- tells the browser not to keep old copies (an edited game shows up on the next load, phone included)
- listens on IPv4 and IPv6 together (otherwise `localhost` waits ~0.2s per file trying IPv6 first)
- keeps connections open (HTTP/1.1) so a game with many files loads over one connection
Run:  python tools/serve.py [port]
"""
import functools, http.server, os, socket, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    address_family = socket.AF_INET6
    daemon_threads = True

    def server_bind(self):
        try:
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        except Exception:
            pass
        super().server_bind()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8790
    srv = Server(("::", port), functools.partial(Handler, directory=ROOT))
    print("[OK] serving", port)
    srv.serve_forever()
