# -*- coding: utf-8 -*-
"""Bot survival matrix: every hero x stage, N runs each. usage: matrix.py [runs] [mode] [stages e.g. 012]"""
import sys, json
from common import Session
runs = int(sys.argv[1]) if len(sys.argv) > 1 else 3
mode = sys.argv[2] if len(sys.argv) > 2 else "bot"
stages = [int(c) for c in (sys.argv[3] if len(sys.argv) > 3 else "012")]
heroes = ["byeol", "gurumi", "ssing", "muji", "clover", "jjirit", "pogeun", "pokjuk"]
allt = []
for stage in stages:
    for hero in heroes:
        s = Session("phone")   # fresh save each hero: no meta upgrades, no quest unlocks carried over
        ts = []; ev = 0; wins = 0
        for r in range(runs):
            s.ev("""([hero,stage,mode,seed]) => { const d=SW.Save.data; d.heroes[hero]=1; d.stars=0; SW.Bot.still = mode==='still'; SW.Bot.random = mode==='random'; SW.Bot.endless=false; SW.Bot.log=[]; SW.Bot.evoLog=[]; SW.Game.state='menu'; SW.Game.start(hero,stage,seed); }""", [hero, stage, mode, 5000 + r * 131 + stage * 7])
            while True:
                st = s.ev("SW.Bot.run(6000)")
                if st["state"] == "over": break
            ts.append(st["t"]); ev += st["evos"]; wins += 1 if st["won"] else 0
        allt += ts
        print("stage %d %-7s %-5s times=%s  over8min=%d/%d wins=%d evos=%d  errors=%d" % (stage, hero, mode, ts, sum(1 for t in ts if t >= 480), runs, wins, ev, len(s.errors)))
        if s.errors: print("   ", s.errors[:3])
        s.close()
allt.sort()
print("ALL n=%d median=%d over8min=%d under2min=%d" % (len(allt), allt[len(allt)//2], sum(1 for t in allt if t >= 480), sum(1 for t in allt if t < 120)))
