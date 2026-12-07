# -*- coding: utf-8 -*-
"""Balance / full-run simulation with the bot. usage: sim.py [runs] [hero] [stage] [still|bot|random] [endless]"""
import sys, json, time
from common import Session, report

runs = int(sys.argv[1]) if len(sys.argv) > 1 else 3
hero = sys.argv[2] if len(sys.argv) > 2 else "byeol"
stage = int(sys.argv[3]) if len(sys.argv) > 3 else 0
mode = sys.argv[4] if len(sys.argv) > 4 else "bot"
endless = len(sys.argv) > 5
s = Session("phone")
for r in range(runs):
    s.ev("""([hero,stage,mode,seed,endless]) => { const d=SW.Save.data; d.heroes[hero]=1; SW.Bot.still = mode==='still'; SW.Bot.random = mode!=='bot'; SW.Bot.endless=endless; SW.Bot.log=[]; SW.Bot.evoLog=[]; SW.Game.state='menu'; SW.Game.start(hero,stage,seed); }""", [hero, stage, mode, 1000 + r * 77, endless])
    t0 = time.time()
    while True:
        st = s.ev("SW.Bot.run(3600)")
        if st["state"] == "over" or (endless and st["t"] > 1500):
            break
    log = s.ev("SW.Bot.log")
    print("run %d (%s, stage %d, %s): t=%d lv=%d kills=%d boss=%d evos=%d won=%s  [%s] [%s]  (%.1fs real)" % (r, hero, stage, mode, st["t"], st["lv"], st["kills"], st["bossKills"], st["evos"], st["won"], st["weapons"], st["passives"], time.time() - t0))
    if "-v" in sys.argv or runs == 1:
        for l in log:
            print("   ", json.dumps(l))
    print("    evo:", json.dumps(s.ev("SW.Bot.evoLog"), ensure_ascii=True))
print("errors:", s.errors)
s.close()
