from _paths import HERE, REPO, OUT
import mimetypes, time, sys
from playwright.sync_api import sync_playwright
R=REPO
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:300])); pg.on('console',lambda m: errs.append(m.text[:300]) if m.type in ('error','warning') and 'willRead' not in m.text else None)
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose3.js').read(),content_type='application/javascript')
        path=u.split('x.test/')[1].split('?')[0] or 'index.html'
        try: r.fulfill(body=open(R+'/'+path,'rb').read(),content_type=mimetypes.guess_type(path)[0])
        except FileNotFoundError: r.fulfill(status=404,body='')
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=90000)
    E=pg.evaluate
    E("()=>{window.__eg=[]; const sc0=__gwScene; const ce=sc0.collectEgg.bind(sc0); sc0.collectEgg=(id)=>{__eg.push(id); return ce(id);}; __step(500); __gwScene.timeOfDay=0.45;}")
    def cur(): return E("()=>({u:GW.Under.current(), room:GW.Interior.current(), card:(GW.RoadTrip.lastCard||'').slice(0,50), clues:GW.DigMystery.count()})")
    def step(t=2.4):
        for i in range(int(t*2)): time.sleep(0.5); E("()=>__step(300)")
        return cur()
    def click(mod,zid): return E("([m,z])=>{const M=GW[m]; const zz=M._zones().find(q=>q.id===z); if(!zz) return 'NOZONE'; if(zz.off) return 'OFF'; M._click((zz.x0+zz.x1)/2,(zz.y0+zz.y1)/2); return (M._state().lastSaid||'').slice(0,50)}",[mod,zid])
    def room(map,key,n=4):
        print(click(map,'door-'+key)); time.sleep(0.8)
        r=E("([n])=>{__step(2500); const sc=__mgr.active; const st=sc.art.statics.filter(s=>s.fn&&!s.stop); st.forEach(s=>{for(let i=0;i<n;i++) s.fn(sc,s);}); const r=[GW.Interior.current(), (sc.people||[]).map(v=>[v.pd.name,!v.away]), __eg.slice(-3), GW.DigMystery.count()]; GW.Interior.close(); __step(1200); return r;}",[n]); print(r)
    E("()=>{['well','vault','library'].forEach(w=>GW.Under.find(w)); GW.Under.down('well');}"); print(step(3))
    print(click('Crossways','cart')); print(step(4))
    for z in ['opillar','opillar','hpillar','morel','morel','morel','arch']: print(z, click('Glowcap',z))
    for k in ['glow-morel','glow-bath','glow-garden']: room('Glowcap',k)
    E("()=>{__gwScene.timeOfDay=0.95}"); E("()=>__step(500)"); room('Glowcap','glow-garden',1); E("()=>{__gwScene.timeOfDay=0.45}")
    print(click('Glowcap','arch')); print(step(4))
    for i in range(8): click('OldStreets','lamp%d'%i)
    print(click('OldStreets','sign'))
    for k in ['old-bakery','old-school','old-lamps']: room('OldStreets',k)
    print(click('OldStreets','doors')); print(click('OldStreets','doors')); print(step(4))
    print(click('Founders','roll'))
    for k in ['found-archive','found-feast']: room('Founders',k,2)
    print('eggs', E("()=>__eg"))
    E("()=>['house-names','sideways-rope','small-pick'].forEach(c=>GW.DigMystery.clue(c))")
    print(click('Founders','gate')); time.sleep(0.8)
    print(E("()=>{__step(2500); const sc=__mgr.active; sc.art.statics.filter(s=>s.fn&&!s.stop).forEach(s=>s.fn(sc,s)); return [GW.Interior.current(), GW.DigMystery.count()]}"))
    for i in range(26): time.sleep(0.7); E("()=>__step(300)")
    print('after finale', cur(), E("()=>[GW.Under.flag('finale'), GW.UnderVillage.visible(), __eg.slice(-2)]"))
    E("()=>{__gwScene.timeOfDay=0.5}"); time.sleep(0.6)
    print(E("()=>[GW.UnderVillage.nutmegHere(), GW.Buildings.NUTMEG.tap(), GW.Buildings.NUTMEG.info.text.slice(0,40), GW.Buildings.PLAQUE.tap(), GW.Buildings.PLAQUE.info.text.slice(0,40)]"))
    print(E("()=>GW.Buildings.PLAQUE.tap()")); print(step(4))
    print(E("()=>GW.UnderUI.current()"), [x.text if False else '' for x in []])
    print(E("()=>[GW.Crossways.pipOut(0.5), GW.Interior.people('under-teaburrow',0.5).map(p=>[p.name,p.here])]"))
    print('ierr', E("()=>window.__ierr")); print('errs', errs[:6])
    b.close()
