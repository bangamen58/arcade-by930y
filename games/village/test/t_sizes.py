# -*- coding: utf-8 -*-
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
with sync_playwright() as pw:
    for size in ["phone", "land", "tablet", "pc"]:
        br, page, errs = open_page(pw, size)
        page.on("requestfailed", lambda r: print("[WARN] reqfail", r.url))
        page.on("response", lambda r: print("[WARN] 404", r.url) if r.status == 404 else None)
        page.wait_for_timeout(500)
        print(shot(page, "home_" + size))
        for e in errs: print("[FAIL]", size, e.encode("ascii", "replace").decode())
        br.close()
    print("[OK] done")
