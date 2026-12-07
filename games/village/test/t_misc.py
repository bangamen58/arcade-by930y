# -*- coding: utf-8 -*-
# 연구, 보석으로 당기기, 치우기, 일꾼 오두막, 설정·도움말, 처음부터 다시
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def check(name, cond, extra=""):
    print(("[OK] " if cond else "[FAIL] ") + name + (" " + str(extra) if extra != "" else ""))
    if not cond: fails.append(name)
SET = "() => { var S=V.S; S.tut=5; S.fruit=2400; S.dew=2400; S.gem=60; V.find('hq').lv=3; S.b.push({id:S.nid++,t:'barracks',lv:2,x:16,y:16,up:0,us:0,ct:V.now(),st:0},{id:S.nid++,t:'lab',lv:1,x:13,y:16,up:0,us:0,ct:V.now(),st:0}); V.save(); V.Home.fit(); }"
def tapb(page, t, z=0.3):
    p = page.evaluate("a => { var b = V.find(a[0]), w = V.BLD[b.t].w; return V.R.toScreen(b.x + w/2, b.y + w/2, a[1]); }", [t, z])
    page.touchscreen.tap(p[0], p[1]); page.wait_for_timeout(250)
with sync_playwright() as pw:
    br, page, errs = open_page(pw, "phone")
    page.evaluate(SET); page.wait_for_timeout(300)
    # 연구
    tapb(page, "lab", 0.5); check("lab selected", page.evaluate("V.H.sel && V.H.sel.t") == "lab")
    page.locator("#selbar .sb", has_text="연구").click(); page.wait_for_timeout(250); shot(page, "misc_phone_lab")
    page.locator("#mBody .card", has_text="콩알 병사").click(); page.wait_for_timeout(300)
    check("research started", page.evaluate("!!V.S.ru"))
    shot(page, "misc_phone_lab2")
    page.locator("#mBody .big", has_text="바로 끝내기").click(); page.wait_for_timeout(500)
    check("research rushed -> lv2", page.evaluate("V.resLv('pea')") == 2, page.evaluate("JSON.stringify([V.S.res, V.S.gem])"))
    page.locator("#mClose").click()
    # 올리기 + 보석으로 바로 끝
    page.evaluate("V.H.sel=null"); tapb(page, "barracks", 0.3)
    page.locator("#selbar .sb", has_text="올리기").click(); page.wait_for_timeout(300)
    check("barracks upgrading", page.evaluate("V.find('barracks').up > 0"))
    shot(page, "misc_phone_upgrading")
    page.locator("#selbar .sb", has_text="바로 끝").click(); page.wait_for_timeout(600)
    check("rush done -> lv3", page.evaluate("V.find('barracks').lv") == 3)
    # 바윗돌 치우기
    page.evaluate("V.H.sel=null"); g0 = page.evaluate("V.S.gem")
    tapb(page, "rockO", 0.1)
    if page.evaluate("V.H.sel && V.H.sel.t") == "rockO":
        page.locator("#selbar .sb", has_text="치우기").click(); page.wait_for_timeout(300)
        check("obstacle cleaned, gem gained", page.evaluate("V.S.gem") > g0 and page.evaluate("V.S.stat.cleaned") == 1)
    else: check("rock selected", False, page.evaluate("V.H.sel && V.H.sel.t"))
    # 일꾼 오두막(보석)
    page.locator("#bBuild").click(); page.wait_for_timeout(200)
    page.locator("#mBody .card", has_text="일꾼 오두막").click(); page.wait_for_timeout(200); page.locator("#plOk").click(); page.wait_for_timeout(300)
    check("3rd hut bought", page.evaluate("V.workers()") == 3, page.evaluate("V.S.gem"))
    # 설정, 도움말
    page.locator("#bSet").click(); page.wait_for_timeout(200); shot(page, "misc_phone_settings")
    page.locator("#mBody .big", has_text="소리").click(); check("sound off", page.evaluate("V.S.snd") == 0)
    page.locator("#mBody .big", has_text="하는 방법").click(); page.wait_for_timeout(200); shot(page, "misc_phone_help")
    page.locator("#mBody .big", has_text="알았어요").click()
    # 병사 설명
    page.locator("#chArmy").click(); page.wait_for_timeout(200); page.locator("#mBody .ti").nth(2).click(); page.wait_for_timeout(200); shot(page, "misc_phone_troopinfo")
    page.locator("#mBody .big", has_text="돌아가기").click(); page.wait_for_timeout(150); page.locator("#mClose").click()
    # 습격 찾기 -> 다음 마을 -> 돌아가기 (병사 안 잃음)
    page.evaluate("V.S.army={pea:6}; V.S.fruit=500")
    page.locator("#bRaid").click(); page.wait_for_timeout(500)
    n1 = page.evaluate("V.BC.base.name"); page.locator("#bNext").click(); page.wait_for_timeout(500)
    check("next village costs fruit", page.evaluate("V.S.fruit") == 500 - 10 * 3, page.evaluate("V.S.fruit"))
    page.locator("#bQuit").click(); page.wait_for_timeout(300)
    check("back home, army kept", page.evaluate("V.mode") == "home" and page.evaluate("V.S.army.pea") == 6)
    # 처음부터 다시
    page.locator("#bSet").click(); page.wait_for_timeout(200)
    page.locator("#mBody .big", has_text="처음부터").click(); page.wait_for_timeout(150); page.locator("#mBody .big.bad").click()
    page.wait_for_function("window.V && V.S && V.R && V.R.W"); page.wait_for_timeout(400)
    check("reset to new game", page.evaluate("V.S.tut") == 0 and page.evaluate("V.S.b.length") == 14)
    for e in errs: print("[FAIL] err", e.encode("ascii", "replace").decode()); fails.append("err")
    print("RESULT misc fails=%d" % len(fails))
    br.close()
