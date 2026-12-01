# -*- coding: utf-8 -*-
"""Preview server. Like `python -m http.server`, plus:
- tells the browser not to keep old copies (an edited game shows up on the next load, phone included)
- listens on IPv4 and IPv6 together (otherwise `localhost` waits ~0.2s per file trying IPv6 first)
- keeps connections open (HTTP/1.1) so a game with many files loads over one connection
- a tiny shared data store under /db/ for the family leaderboard and two-player rooms while playing
  on home Wi-Fi. It speaks the same subset as the online store (Firebase Realtime Database REST):
      GET / PUT / PATCH / DELETE  /db/<path>.json
      GET with "Accept: text/event-stream" keeps the connection open and sends put/patch events.
  Scores are kept in data/db.json; rooms are memory only.
Run:  python tools/serve.py [port]
"""
import functools, http.server, io, json, os, queue, socket, sys, threading
from urllib.parse import urlsplit, unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "db.json")

LOCK = threading.Lock()
DB = {}
SUBS = []  # (path parts, queue)
MAX_BODY = 200 * 1024


def load():
    global DB
    try:
        with io.open(DATA, "r", encoding="utf-8") as f:
            DB = json.load(f)
    except Exception:
        DB = {}


def save():
    """Write everything except rooms (they are short-lived)."""
    keep = {}
    for fam, v in (DB.get("f") or {}).items():
        if isinstance(v, dict):
            keep[fam] = {k: x for k, x in v.items() if k != "rooms"}
    try:
        os.makedirs(os.path.dirname(DATA), exist_ok=True)
        tmp = DATA + ".tmp"
        with io.open(tmp, "w", encoding="utf-8") as f:
            json.dump({"f": keep}, f, ensure_ascii=False)
        os.replace(tmp, DATA)
    except Exception:
        pass


def node(parts):
    cur = DB
    for p in parts:
        if not isinstance(cur, dict) or p not in cur:
            return None
        cur = cur[p]
    return cur


def assign(parts, val):
    """Set the value at parts. None (or an empty dict) removes it and any parent left empty."""
    global DB
    if not parts:
        DB = val if isinstance(val, dict) else {}
        return
    if val is None or val == {}:
        chain, cur = [], DB
        for p in parts[:-1]:
            if not isinstance(cur, dict) or p not in cur:
                return
            chain.append((cur, p))
            cur = cur[p]
        if isinstance(cur, dict):
            cur.pop(parts[-1], None)
        while chain:
            parent, key = chain.pop()
            if parent[key] == {}:
                del parent[key]
            else:
                break
        return
    cur = DB
    for p in parts[:-1]:
        if not isinstance(cur.get(p), dict):
            cur[p] = {}
        cur = cur[p]
    cur[parts[-1]] = val


def notify(parts, kind, data):
    for sub, q in list(SUBS):
        if parts[:len(sub)] == sub:  # the change is at or below what they watch
            q.put((kind, "/" + "/".join(parts[len(sub):]), data))
        elif sub[:len(parts)] == parts:  # a parent of what they watch changed
            q.put(("put", "/", node(sub)))


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass

    # ---- /db ----
    def db_parts(self):
        path = unquote(urlsplit(self.path).path)
        if not (path == "/db.json" or path.startswith("/db/")):
            return None
        path = path[3:]
        if path.endswith(".json"):
            path = path[:-5]
        return [p for p in path.split("/") if p]

    def send_json(self, val, code=200):
        body = json.dumps(val, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def read_body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > MAX_BODY:
            return False, None
        raw = self.rfile.read(n) if n else b"null"
        try:
            return True, json.loads(raw.decode("utf-8"))
        except Exception:
            return False, None

    def stream(self, parts):
        q = queue.Queue()
        with LOCK:
            first = node(parts)
            SUBS.append((parts, q))
        try:
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Connection", "close")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.close_connection = True

            def emit(kind, path, data):
                msg = "event: %s\ndata: %s\n\n" % (kind, json.dumps({"path": path, "data": data}, ensure_ascii=False))
                self.wfile.write(msg.encode("utf-8"))
                self.wfile.flush()

            emit("put", "/", first)
            while True:
                try:
                    kind, path, data = q.get(timeout=20)
                    emit(kind, path, data)
                except queue.Empty:
                    self.wfile.write(b"event: keep-alive\ndata: null\n\n")
                    self.wfile.flush()
        except Exception:
            pass
        finally:
            with LOCK:
                for i, s in enumerate(SUBS):
                    if s[1] is q:
                        del SUBS[i]
                        break

    def do_GET(self):
        parts = self.db_parts()
        if parts is None:
            return super().do_GET()
        if "text/event-stream" in (self.headers.get("Accept") or ""):
            return self.stream(parts)
        with LOCK:
            val = node(parts)
        self.send_json(val)

    def write(self, kind):
        parts = self.db_parts()
        if parts is None or len(parts) < 2 or parts[0] != "f":
            return self.send_json({"error": "bad path"}, 400)
        ok, val = (True, None) if kind == "delete" else self.read_body()
        if not ok:
            return self.send_json({"error": "bad body"}, 400)
        with LOCK:
            if kind == "patch":
                if not isinstance(val, dict):
                    return self.send_json({"error": "patch needs an object"}, 400)
                for k, v in val.items():
                    assign(parts + [p for p in k.split("/") if p], v)
                notify(parts, "patch", val)
            else:
                assign(parts, val)
                notify(parts, "put", val)
            if "rooms" not in parts[:3]:
                save()
        self.send_json(val)

    def do_PUT(self):
        self.write("put")

    def do_PATCH(self):
        self.write("patch")

    def do_DELETE(self):
        self.write("delete")

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, PUT, PATCH, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", "0")
        self.end_headers()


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
    load()
    srv = Server(("::", port), functools.partial(Handler, directory=ROOT))
    print("[OK] serving", port)
    srv.serve_forever()
