from _paths import HERE, REPO, OUT
import sys,json
from playwright.sync_api import sync_playwright
R=REPO+'/js/'
MAP=sys.argv[1]  # Flats | Mesa
mods=['world-art.js','island-art.js','sprites.js','wood-art.js','westroad-art.js','westroad.js','roadtrip.js','sallow-art.js','sallow.js','mesa-art.js','mesa.js','velmarrow-art.js','canal.js','oldquarter.js','heights.js','crown.js','sunken.js','north-art.js','north-art2.js','hold-art.js','star-ui.js','hold-ui.js','star-home.js','mossback.js','bellmeadow.js','corkscrew.js','gatehall.js','deeps.js','starchamber.js','velmarrow-ui.js','under-ui.js','under-art.js','crossways.js','glowcap.js','oldstreets.js','founders.js','mill-art.js','milllane.js','rail.js','east-ui.js','east-art.js','emberdown.js','sail.js','wind-art.js','kite.js','windsteps.js','high-art.js','greatkite.js','highsteps.js','creatures.js','aerie-art.js','aerie-home.js','aerie.js','dragon-art.js','lantern-art.js','big-art.js','march-ui.js','cutscene.js','smudge.js','embermarch.js','lanternfall.js','highpools.js','longtable.js','tallgarden.js']
import os
mods=[m for m in mods if os.path.exists(R+m)]+['northvillage.js']
OXS={'Flats':60000,'Mesa':66000,'Canal':72000,'OldQ':78000,'Heights':84000,'Crown':90000,'Sunken':96000,'Mossback':102000,'Bellmeadow':108000,'Corkscrew':114000,'GateHall':120000,'Deeps':126000,'Star':132000,'Crossways':140000,'Glowcap':146000,'OldStreets':152000,'Founders':158000,'MillLane':164000,'Emberdown':170000,'Windsteps':176000,'HighSteps':182000,'Aerie':188000,'Embermarch':194000,'Lanternfall':200000,'HighPools':206000,'LongTable':212000,'TallGarden':218000,'North':30000}
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1300,'height':1000}); errs=[]
    pg.on('console',lambda m: errs.append(m.text) if m.type in('warning','error') and 'willRead' not in m.text else None); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.route('http://x.test/',lambda r:r.fulfill(body='<html><body style="margin:0"><canvas id=c></canvas></body></html>',content_type='text/html'))
    pg.goto('http://x.test/')
    pg.add_script_tag(content=open(HERE+'/stub.js').read())
    for n in mods: pg.add_script_tag(content=open(R+n).read())
    E=pg.evaluate
    print(E("""(MAP)=>{localStorage.clear(); window.SEASON='spring'; GW.Season={get:()=>SEASON}; window.S=mkScene(); S.dayCount=0; window.eggs=[]; window.seen=[];
      const o={getTime:()=>S.timeOfDay,onEgg:i=>eggs.push(i),onSight:i=>seen.push(i)};
      window.M=GW[MAP]; GW.Road.install(S,o); M.install(S,o);
      window.T=1000; window.run=(ms)=>{for(let i=0;i<ms/50;i++){T+=50;M.update(T,50);}};
      window.shot=(v,night)=>{const c=document.getElementById('c');c.width=1300;c.height=Math.round(1300*v.h/v.w);S.render(c,v,night);};
      window.tap=(id)=>{const z=M._zones().find(z=>z.id===id); if(!z) return 'NOZONE '+id; if(z.off) return 'OFF '+id; return M._click((z.x0+z.x1)/2,(z.y0+z.y1)/2)+' | '+(M._state().lastSaid||'').slice(0,90);};
      S.timeOfDay=0.35; let t0=performance.now(); M.enter({fade:false}); const ms=performance.now()-t0; run(1500);
      return {ms:Math.round(ms), active:M.active(), zones:M._zones().length};}""",MAP))
    def snap(name,v,night=False):
        E("([v,n])=>shot(v,n)",[v,night]); pg.locator('#c').screenshot(path=f'{OUT}/{name}.png')
    OX=OXS[MAP]
    V={'x':OX-700,'y':-560,'w':1560,'h':1340} if MAP in ('Crossways','Glowcap','OldStreets','Founders','MillLane') else {'x':OX-720,'y':-320,'w':1760,'h':1220} if MAP not in ('Canal','OldQ','Heights','Crown','Sunken','Mossback','Bellmeadow','Corkscrew','GateHall','Deeps','Star') else ({'x':OX-860,'y':-380,'w':2040,'h':1380} if MAP=='Canal' else ({'x':OX-760,'y':-560,'w':1840,'h':1440} if MAP=='Heights' else {'x':OX-820,'y':-420,'w':1980,'h':1440} if MAP in ('Crown','Sunken') else {'x':OX-820,'y':-560,'w':1980,'h':1560} if MAP in ('Mossback','Bellmeadow') else {'x':OX-760,'y':-820,'w':1700,'h':1300} if MAP=='Corkscrew' else {'x':OX-700,'y':-560,'w':1560,'h':1100} if MAP=='GateHall' else {'x':OX-640,'y':-560,'w':1520,'h':1060} if MAP=='Deeps' else {'x':OX-640,'y':-600,'w':1400,'h':1260} if MAP=='Star' else {'x':OX-800,'y':-420,'w':1880,'h':1300}))
    if MAP=='LongTable': V={'x':OX-900,'y':-660,'w':1800,'h':1520}
    if MAP=='TallGarden': V={'x':OX-900,'y':-660,'w':1800,'h':1540}
    if MAP=='Lanternfall': V={'x':OX-900,'y':-560,'w':1800,'h':1460}
    if MAP=='HighPools': V={'x':OX-820,'y':-560,'w':1640,'h':1440}
    if MAP=='Embermarch': V={'x':OX-860,'y':-460,'w':2000,'h':1420}
    if MAP=='Aerie': V={'x':OX-760,'y':-380,'w':1840,'h':1340}
    if MAP=='HighSteps': V={'x':OX-720,'y':-420,'w':1760,'h':1320}
    if MAP=='Windsteps': V={'x':OX-960,'y':-400,'w':1920,'h':1380}
    if MAP=='Emberdown': V={'x':OX-900,'y':-420,'w':2100,'h':1480}
    for a in sys.argv[2:]: exec(a)
    print('errs', errs[:8]); b.close()
