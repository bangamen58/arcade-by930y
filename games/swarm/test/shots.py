# -*- coding: utf-8 -*-
"""Screenshots of many screens. usage: shots.py [size] [tag]"""
import sys, time
from common import Session, report
size = sys.argv[1] if len(sys.argv) > 1 else "phoneP"
s = Session(size)
ok = True
def start(hero, stage, seed):
    s.ev("([h,st,sd]) => { SW.Save.data.heroes[h]=1; SW.Bot.still=false; SW.Bot.random=false; SW.Bot.endless=false; SW.Game.state='menu'; SW.Game.start(h,st,sd); }", [hero, stage, seed])
def live(sec=0.35):
    s.ev("SW.Game.ext=false"); time.sleep(sec)
def until(t):
    while True:
        st = s.ev("SW.Bot.run(600)")
        if st["state"] == "over" or st["t"] >= t: return st
# stage 0 at several times
start("byeol", 0, 5131)
for t, name in [(100, "a_1m40"), (185, "b_boss1"), (365, "c_boss2"), (600, "d_10m")]:
    st = until(t)
    if st["state"] == "over": break
    live(); s.shot(size + "_play0_" + name)
st = until(99999)
live(0.5); s.shot(size + "_result"); ok &= report("result no scroll", s.scroll_ok())
print("  run:", st)
s.ev("document.getElementById('rBack').click()"); time.sleep(0.2)
# other stages / heroes
for hero, stage, t in [("muji", 1, 150), ("pokjuk", 2, 200), ("gurumi", 1, 330), ("pogeun", 2, 100), ("jjirit", 0, 200), ("ssing", 0, 150), ("clover", 0, 150)]:
    start(hero, stage, 77 + stage)
    until(t); live(); s.shot("%s_stage%d_%s" % (size, stage, hero))
    s.ev("SW.Game.state='play'; SW.Game.togglePause(); SW.Game.finish()"); time.sleep(0.1)
    s.ev("document.getElementById('rBack').click()")
# chest overlay + victory overlay
start("byeol", 0, 9)
until(20)
s.ev("SW.Game.state='play'; SW.W.openChest(); SW.Game.post()"); live(0.3); s.shot(size + "_chest")
s.ev("SW.Game.closeChest(); SW.W.won=true; SW.Game.post()"); live(0.3); s.shot(size + "_victory")
s.ev("SW.Game.finish()"); time.sleep(0.2); s.ev("document.getElementById('rBack').click()"); time.sleep(0.2)
s.shot(size + "_menu2")
for b, name in [("bUp", "upgrades"), ("bQuest", "quests"), ("bCodex", "codex_enemies")]:
    s.ev("document.getElementById('%s').click()" % b); time.sleep(0.2); s.shot(size + "_" + name)
    ok &= report(name + " no page scroll", s.scroll_ok())
    if b != "bCodex": s.ev("document.getElementById('subClose').click()")
for i, name in [(1, "codex_weapons"), (2, "codex_evo")]:
    s.ev("document.querySelectorAll('#subTabs button')[%d].click()" % i); time.sleep(0.2); s.shot(size + "_" + name)
s.ev("document.getElementById('subClose').click(); document.getElementById('helpb').click()"); time.sleep(0.2); s.shot(size + "_help")
ok &= report("console errors", not s.errors, "; ".join(s.errors[:5]))
s.close()
sys.exit(0 if ok else 1)
