# -*- coding: utf-8 -*-
# 시험 공통: 브라우저 열기, 화면 크기 네 가지, 콘솔 오류 모으기.
import os, sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:8790/games/kart/index.html"
HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, "shots")
os.makedirs(SHOTS, exist_ok=True)
VIEWS = {
    "phoneP": dict(viewport={"width": 375, "height": 812}, device_scale_factor=2, has_touch=True, is_mobile=True),
    "phoneL": dict(viewport={"width": 812, "height": 375}, device_scale_factor=2, has_touch=True, is_mobile=True),
    "tablet": dict(viewport={"width": 768, "height": 1024}, device_scale_factor=2, has_touch=True, is_mobile=True),
    "pc": dict(viewport={"width": 1366, "height": 650}, device_scale_factor=1),
    "phone390": dict(viewport={"width": 390, "height": 780}, device_scale_factor=2, has_touch=True, is_mobile=True),
}

class Sess:
    def __init__(self, pw, view="pc", args=None):
        self.browser = pw.chromium.launch(channel="chrome", headless=True, args=args or ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        self.ctx = self.browser.new_context(**VIEWS[view])
        self.page = self.ctx.new_page()
        self.errors = []
        self.page.on("console", lambda m: self.errors.append("console: " + m.text) if m.type == "error" else None)
        self.page.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e)))
        self.view = view

    def open(self, clear=True):
        self.page.goto(URL)
        if clear:
            self.page.evaluate("() => { Object.keys(localStorage).filter(k => k.indexOf('mini-arcade:kart') === 0).forEach(k => localStorage.removeItem(k)); }")
            self.page.goto(URL)
        self.page.wait_for_function("() => window.K && K.Scene && K.Scene.ready && K.game", timeout=20000)
        self.page.wait_for_timeout(400)

    def shot(self, name):
        p = os.path.join(SHOTS, name + ".png")
        self.page.screenshot(path=p)
        return p

    def close(self):
        self.browser.close()

def ok(cond, msg):
    print(("[OK]   " if cond else "[FAIL] ") + msg)
    return bool(cond)
