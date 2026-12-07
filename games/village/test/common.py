# -*- coding: utf-8 -*-
import os, sys
from playwright.sync_api import sync_playwright
URL = "http://localhost:8790/games/village/index.html"
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "shots")
SIZES = {"phone": (375, 812), "land": (812, 375), "tablet": (768, 1024), "pc": (1366, 650), "phone2": (390, 780)}

def open_page(pw, size="phone", fresh=True):
    w, h = SIZES[size]
    br = pw.chromium.launch(channel="chrome", headless=True)
    mobile = size != "pc"
    ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if mobile else 1, has_touch=mobile, is_mobile=mobile)
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "404" not in m.text else None)
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("response", lambda r: errs.append("404: " + r.url) if r.status == 404 and "favicon" not in r.url else None)
    page.goto(URL)
    if fresh:
        page.evaluate("localStorage.removeItem('mini-arcade:village:save')")
        page.reload()
    page.wait_for_function("window.V && V.S && V.R && V.R.W")
    page.wait_for_timeout(300)
    return br, page, errs

def shot(page, name):
    p = os.path.join(SHOTS, name + ".png")
    page.screenshot(path=p)
    return p
