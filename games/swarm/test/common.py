# -*- coding: utf-8 -*-
"""Shared helpers for swarm tests (Chrome via playwright)."""
import os, sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:8790/games/swarm/index.html"
HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, "shots")
BOT = os.path.join(HERE, "bot.js")
SIZES = {
    "phoneP": dict(viewport={"width": 375, "height": 812}, device_scale_factor=2, has_touch=True, is_mobile=True),
    "phoneL": dict(viewport={"width": 812, "height": 375}, device_scale_factor=2, has_touch=True, is_mobile=True),
    "tablet": dict(viewport={"width": 768, "height": 1024}, device_scale_factor=2, has_touch=True, is_mobile=True),
    "pc": dict(viewport={"width": 1366, "height": 650}, device_scale_factor=1),
    "phone": dict(viewport={"width": 390, "height": 780}, device_scale_factor=2, has_touch=True, is_mobile=True),
}


class Session:
    def __init__(self, size="phone", save=None):
        self.pw = sync_playwright().start()
        self.browser = self.pw.chromium.launch(channel="chrome", headless=True)
        self.ctx = self.browser.new_context(**SIZES[size])
        self.page = self.ctx.new_page()
        self.errors = []
        # /favicon.ico is a root file outside this game folder; its 404 is not ours
        self.page.on("console", lambda m: self.errors.append("console: " + m.text + " @" + str(m.location.get("url"))) if m.type == "error" and "favicon.ico" not in str(m.location.get("url")) else None)
        self.page.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e)))
        self.page.on("response", lambda r: self.errors.append("http %d %s" % (r.status, r.url)) if r.status >= 400 else None)
        if save is not None:
            self.ctx.add_init_script("if(!localStorage.getItem('mini-arcade:swarm:save')) localStorage.setItem('mini-arcade:swarm:save', %s);" % repr(save))
        for attempt in range(3):   # the preview server is shared; retry a slow load
            try:
                self.page.goto(URL)
                self.page.wait_for_function("window.SW && SW.Game && SW.Spr.pStar", timeout=15000)
                break
            except Exception:
                if attempt == 2:
                    raise
                self.errors.clear()
        self.page.add_script_tag(path=BOT)
        self.page.wait_for_function("!!SW.Bot")

    def ev(self, js, arg=None):
        return self.page.evaluate(js, arg)

    def shot(self, name):
        p = os.path.join(SHOTS, name + ".png")
        self.page.screenshot(path=p)
        return p

    def scroll_ok(self):
        return self.ev("document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth")

    def close(self):
        self.browser.close()
        self.pw.stop()


def report(name, ok, extra=""):
    print(("[OK] " if ok else "[FAIL] ") + name + (" " + extra if extra else ""))
    return ok
