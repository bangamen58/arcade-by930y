# -*- coding: utf-8 -*-
"""Per-layer draw cost (median of many draws) under the stress scene."""
import sys
from common import Session
s=Session(sys.argv[1] if len(sys.argv)>1 else "phone")
s.ev("SW.Bot.stressSetup(); SW.Bot.stress(90)")
js="""() => { const W=SW.W, R=SW.Render; const keys=['enN','pjN','ebN','gmN','fxN','nmN','znN','vfN']; const sv={}; keys.forEach(k=>sv[k]=W[k]);
 function t(){ const a=[]; for(let i=0;i<60;i++){ const t0=performance.now(); R.draw(null); a.push(performance.now()-t0);} a.sort((x,y)=>x-y); return +a[30].toFixed(2); }
 const out={}; out.counts=JSON.stringify(sv); out.all=t();
 keys.forEach(k=>W[k]=0); const ws=W.p.weapons; W.p.weapons=[]; out.groundOnly=t();
 W.enN=sv.enN; out.enemies=+(t()-out.groundOnly).toFixed(2); W.enN=0;
 W.gmN=sv.gmN; out.gems=+(t()-out.groundOnly).toFixed(2); W.gmN=0;
 W.ebN=sv.ebN; out.ebullets=+(t()-out.groundOnly).toFixed(2); W.ebN=0;
 W.pjN=sv.pjN; out.proj=+(t()-out.groundOnly).toFixed(2); W.pjN=0;
 W.fxN=sv.fxN; W.nmN=sv.nmN; out.fxnum=+(t()-out.groundOnly).toFixed(2); W.fxN=0; W.nmN=0;
 W.p.weapons=ws; out.weapons=+(t()-out.groundOnly).toFixed(2);
 keys.forEach(k=>W[k]=sv[k]); return out; }"""
for i in range(3): print(s.ev(js))
s.close()
