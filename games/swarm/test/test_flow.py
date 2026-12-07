# -*- coding: utf-8 -*-
"""End-to-end flows: real-time input, full runs to victory/defeat, endless, save/unlock persistence, Net.score."""
import sys, json, time
from common import Session, report
ok = True

# 1) real-time input: touch drag joystick + keyboard (real rAF loop, no fast-forward)
s = Session("phone")
s.ev("document.getElementById('go').click()")
time.sleep(0.3)
ok &= report("game started by tapping start", s.ev("SW.Game.state") == "play")
cdp = s.ctx.new_cdp_session(s.page)
def touch(kind, x, y):
    cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": ([] if kind == "touchEnd" else [{"x": x, "y": y}])})
x0 = s.ev("SW.W.p.x")
touch("touchStart", 200, 600); time.sleep(0.05)
for i in range(8):
    touch("touchMove", 200 + (i + 1) * 12, 600); time.sleep(0.03)
time.sleep(0.6)
x1 = s.ev("SW.W.p.x"); joy = s.ev("SW.Input.joy.on")
s.shot("flow_joystick")
touch("touchEnd", 0, 0); time.sleep(0.15)
ok &= report("touch drag moves hero right (dx=%.0f, joystick shown=%s)" % (x1 - x0, joy), x1 - x0 > 40 and joy)
ok &= report("joystick released", s.ev("SW.Input.joy.on") is False)
s.close()

s = Session("pc")
s.ev("document.getElementById('go').click()"); time.sleep(0.3)
y0 = s.ev("SW.W.p.y")
s.page.keyboard.down("KeyW"); time.sleep(0.5); s.page.keyboard.up("KeyW")
y1 = s.ev("SW.W.p.y")
s.page.keyboard.down("ArrowRight"); time.sleep(0.4); s.page.keyboard.up("ArrowRight")
ok &= report("keyboard W moves hero up (dy=%.0f)" % (y1 - y0), y1 - y0 < -30)
s.page.keyboard.press("Escape"); time.sleep(0.2)
ok &= report("Escape pauses", s.ev("SW.Game.state") == "pause")
s.page.keyboard.press("Escape"); time.sleep(0.2)
ok &= report("Escape resumes", s.ev("SW.Game.state") == "play")
t0 = s.ev("SW.W.t"); time.sleep(1.0); t1 = s.ev("SW.W.t")
ok &= report("real-time loop advances about 1s per second (%.2f)" % (t1 - t0), 0.7 < t1 - t0 < 1.3)
ok &= report("pc errors", not s.errors, "; ".join(s.errors[:3]))
s.close()

# 2) many full runs: defeat/victory result, evolutions, bosses, quests, unlock persistence
s = Session("phone")
s.ev("window.__net=[]; window.Net={score:function(g,v){window.__net.push([g,v]);}}")
wins = 0; evo_total = 0; boss_total = 0; runs = 0; over8 = 0; times = []
for r in range(10):
    hero = s.ev("(()=>{const d=SW.Save.data; const own=SW.HEROES.filter(h=>d.heroes[h.id]).map(h=>h.id); return own[%d %% own.length];})()" % r)
    stage = s.ev("(()=>{let n=0; for(let i=0;i<3;i++) if(SW.UI.stageOpen(i)) n=i; return n;})()") if r % 2 else 0
    s.ev("([h,st,sd]) => { SW.Bot.still=false; SW.Bot.random=false; SW.Bot.endless=false; SW.Game.state='menu'; SW.Game.start(h,st,sd); }", [hero, stage, 4242 + r * 19])
    while True:
        st = s.ev("SW.Bot.run(6000)")
        if st["state"] == "over": break
    runs += 1; wins += 1 if st["won"] else 0; evo_total += st["evos"]; boss_total += st["bossKills"]; times.append(st["t"]); over8 += 1 if st["t"] >= 480 else 0
    res = s.ev("document.getElementById('result').classList.contains('hide')")
    title = s.ev("document.getElementById('rTitle').textContent")
    print("  run %d %s stage %d: t=%d lv=%d kills=%d boss=%d evos=%d won=%s  result shown=%s" % (r, hero, stage, st["t"], st["lv"], st["kills"], st["bossKills"], st["evos"], st["won"], not res))
    if r == 0:
        s.ev("SW.Game.ext=false"); time.sleep(0.4); s.shot("flow_result_first")
    if st["won"] and wins == 1:
        s.ev("SW.Game.ext=false"); time.sleep(0.4); s.shot("flow_result_win")
    ok &= (not res)
    # buy upgrades with earned stars like a player would
    s.ev("(()=>{const d=SW.Save.data; let again=true; while(again){again=false; for(const u of SW.UPS){const lv=d.up[u.id]||0; const c=SW.upCost(u,lv); if(lv<u.max && d.stars>=c && c<=200){d.stars-=c; d.up[u.id]=lv+1; d.st.upBuys++; again=true;}}} SW.Save.store(); SW.Save.checkQuests();})()")
    s.ev("document.getElementById('rBack').click()")
print("  times:", times)
ok &= report("10 runs finished with a result screen", runs == 10)
ok &= report("bosses appeared and were beaten (%d)" % boss_total, boss_total > 0)
ok &= report("evolutions happened (%d)" % evo_total, evo_total > 0)
ok &= report("at least one victory (%d)" % wins, wins > 0)
net = s.ev("window.__net")
ok &= report("Net.score('swarm', best) called each run (%d calls, last %s)" % (len(net), net[-1] if net else None), len(net) == 10 and net[-1][0] == "swarm" and net[-1][1] == s.ev("SW.Save.data.best"))
before = s.ev("JSON.stringify([SW.Save.data.stars, SW.Save.data.best, Object.keys(SW.Save.data.q).length, Object.keys(SW.Save.data.heroes), Object.keys(SW.Save.data.weapons).length, SW.Save.data.st.wins, SW.Save.data.up, Object.keys(SW.Save.data.codex.evo)])")
print("  save:", before)
key_ok = s.ev("Object.keys(localStorage).filter(k=>k.indexOf('swarm')>=0).every(k=>k.indexOf('mini-arcade:swarm:')===0) && !!localStorage.getItem('mini-arcade:swarm:save')")
ok &= report("localStorage key is mini-arcade:swarm:...", key_ok)
s.page.reload(); s.page.wait_for_function("window.SW && SW.Game && SW.Spr.pStar"); s.page.add_script_tag(path=__import__('common').BOT)
after = s.ev("JSON.stringify([SW.Save.data.stars, SW.Save.data.best, Object.keys(SW.Save.data.q).length, Object.keys(SW.Save.data.heroes), Object.keys(SW.Save.data.weapons).length, SW.Save.data.st.wins, SW.Save.data.up, Object.keys(SW.Save.data.codex.evo)])")
ok &= report("save survives reload", before == after)
ok &= report("quests done > 10 and new heroes/weapons unlocked", s.ev("Object.keys(SW.Save.data.q).length > 10 && Object.keys(SW.Save.data.heroes).length > 2 && Object.keys(SW.Save.data.weapons).length > 8"))
if wins:
    ok &= report("next stage opened after a win", s.ev("SW.UI.stageOpen(1)"))
time.sleep(0.3); s.shot("flow_menu_after_runs")
# buy a hero with stars through the real button
s.ev("SW.Save.data.stars += 300; SW.Save.data.heroes.ssing = 0; delete SW.Save.data.heroes.ssing; SW.UI.setSel('ssing',0); SW.UI.menu()")
dis = s.ev("document.getElementById('go').disabled")
s.ev("document.getElementById('heroBuy').click()")
ok &= report("locked hero cannot start, buying with stars unlocks", dis and s.ev("!!SW.Save.data.heroes.ssing && !document.getElementById('go').disabled"))
# upgrade shop through real buttons
s.ev("SW.Save.data.stars += 5000; SW.Save.data.up={}; document.getElementById('bUp').click()")
n = s.ev("(()=>{let n=0; for(let i=0;i<60;i++){const b=[...document.querySelectorAll('#subBody .buy')].find(b=>!b.disabled); if(!b) break; b.click(); n++;} return n;})()")
ok &= report("upgrade shop buys work (%d purchases, hp upgrade lv %s)" % (n, s.ev("SW.Save.data.up.maxhp")), n > 20)
s.ev("document.getElementById('subClose').click()")
# upgraded stats apply in a run, incl. revive
s.ev("SW.Save.data.up.revive=1; SW.Game.start('byeol',0,5)")
hp = s.ev("SW.W.p.maxHp"); rv = s.ev("SW.W.p.revives")
s.ev("SW.W.hitPlayer(9999)")
ok &= report("meta upgrades apply (maxHp %d) and revive works once" % hp, hp == 150 and rv == 1 and s.ev("!SW.W.over && SW.W.p.revives===0 && SW.W.p.hp>0"))
s.ev("SW.W.p.inv=0; SW.W.hitPlayer(9999); SW.Game.post()")
ok &= report("second knockout ends the run", s.ev("SW.Game.state") == "over")
s.ev("document.getElementById('rBack').click()")
# 3) victory -> endless continues past 15:00, bosses keep coming
s.ev("SW.Bot.endless=true; SW.Game.start('byeol',0,31337); SW.W.god=true")
saw_victory = False
while True:
    st = s.ev("(()=>{ const G=SW.Game; G.ext=true; for(let i=0;i<3000;i++){ if(G.state==='play'){SW.Bot.move(); G.tick();} else if(G.state==='levelup'){G.choose(SW.Bot.pick(G.cards));} else if(G.state==='chest'){G.closeChest();} else break; } return SW.Bot.summary(); })()")
    if st["state"] == "victory":
        saw_victory = True
        s.ev("SW.Game.ext=false"); time.sleep(0.4); s.shot("flow_victory")
        s.ev("document.getElementById('vMore').click()")
    if st["t"] >= 1320 or st["state"] == "over": break
ok &= report("victory dialog at 15:00, endless continues to %ds (bosses beaten %d, alive now %d)" % (st["t"], st["bossKills"], s.ev("SW.W.bosses.length")), saw_victory and st["t"] >= 1320)
s.ev("SW.Game.ext=false"); time.sleep(0.4); s.shot("flow_endless_22min")
s.ev("SW.W.god=false; SW.Game.togglePause()"); time.sleep(0.3); s.shot("flow_pause_late")
s.ev("document.getElementById('pQuit').click()"); time.sleep(0.3)
ok &= report("quit from pause shows result (won=%s)" % s.ev("SW.Game.last.won"), s.ev("SW.Game.state") == "over" and s.ev("SW.Game.last.won") is True)
s.shot("flow_result_endless")
ok &= report("no console errors in flows", not s.errors, "; ".join(s.errors[:5]))
s.close()

# 4) without Net at all: nothing throws
s = Session("phone")
s.ev("delete window.Net; SW.Game.start('byeol',0,1); SW.W.hitPlayer(9999); SW.Game.post()")
ok &= report("ends fine without Net", s.ev("SW.Game.state") == "over" and not s.errors)
s.close()
print("[OK] flows done" if ok else "[FAIL] flows had failures")
sys.exit(0 if ok else 1)
