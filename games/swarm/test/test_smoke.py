# -*- coding: utf-8 -*-
"""Load at 4 sizes, take menu / play / overlay screenshots, collect console errors."""
import sys, time
from common import Session, report

ok = True
for size in ["phoneP", "phoneL", "tablet", "pc"]:
    s = Session(size)
    ok &= report(size + " no scroll (menu)", s.scroll_ok())
    s.shot(size + "_1_menu")
    s.ev("document.getElementById('go').click()")
    s.ev("SW.Bot.run(60*45)")           # 45s fast-forward with bot
    s.ev("SW.Game.ext=false")
    time.sleep(0.5)
    st = s.ev("SW.Game.state")
    if st == "play":
        s.shot(size + "_2_play")
    else:
        s.shot(size + "_2_" + st)
    # force a level-up screen
    s.ev("SW.Game.ext=true; if(SW.Game.state==='levelup'){} else { SW.W.addXp(9999); SW.Game.state==='play' && SW.Game.post(); }")
    time.sleep(0.4)
    s.shot(size + "_3_levelup")
    ok &= report(size + " levelup shown", s.ev("SW.Game.state") == "levelup" and s.ev("document.querySelectorAll('#cards .cd').length") == 3)
    s.ev("while(SW.Game.state==='levelup') SW.Game.choose(0)")
    s.ev("SW.Game.ext=false; SW.Game.togglePause()")
    time.sleep(0.3)
    s.shot(size + "_4_pause")
    ok &= report(size + " no scroll (pause)", s.scroll_ok())
    s.ev("SW.Game.resume(); SW.Game.ext=true; SW.Bot.run(60*200)")
    s.ev("SW.Game.ext=false")
    time.sleep(0.6)
    s.shot(size + "_5_later_" + s.ev("SW.Game.state"))
    print("   state:", s.ev("JSON.stringify(SW.Bot.summary())"))
    ok &= report(size + " console errors", not s.errors, "; ".join(s.errors[:5]))
    s.close()
print("[OK] smoke done" if ok else "[FAIL] smoke had failures")
sys.exit(0 if ok else 1)
