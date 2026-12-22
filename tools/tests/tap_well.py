from _paths import HERE, REPO, OUT
import mimetypes, time, sys
from playwright.sync_api import sync_playwright
R=REPO
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:300])); pg.on('console',lambda m: errs.append(m.text[:300]) if m.type in ('error','warning') and 'willRead' not in m.text else None)
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose4.js').read(),content_type='application/javascript')
        path=u.split('x.test/')[1].split('?')[0] or 'index.html'
        try: r.fulfill(body=open(R+'/'+path,'rb').read(),content_type=mimetypes.guess_type(path)[0])
        except FileNotFoundError: r.fulfill(status=404,body='')
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=90000)
    E=pg.evaluate
    E("()=>{window.__eg=[]; const sc0=__gwScene; const ce=sc0.collectEgg.bind(sc0); sc0.collectEgg=(id)=>{__eg.push(id); return ce(id);}; __step(500); __gwScene.timeOfDay=0.4;}")
    def cur(): return E("()=>({u:GW.Under.current(), room:GW.Interior.current(), card:(GW.RoadTrip.lastCard||'').slice(0,50), found:GW.Under.foundCount()})")
    def step(t=2.4):
        for i in range(int(t*2)): time.sleep(0.5); E("()=>__step(300)")
        return cur()
    def click(mod,zid): return E("([m,z])=>{const M=GW[m]; const zz=M._zones().find(q=>q.id===z); if(!zz) return 'NOZONE'; if(zz.off) return 'OFF'; M._click((zz.x0+zz.x1)/2,(zz.y0+zz.y1)/2); return 'ok '+(M._state().lastSaid||'').slice(0,70)}",[mod,zid])
    print(E("()=>__inH.map(h=>h[0]).join(',')"))
    import time
    tap="""()=>{const x=-32,y=268; const p={x,y,worldX:x,worldY:y,isDown:false}; __inH.filter(q=>q[0]==='pointerdown').forEach(q=>q[1](p)); __inH.filter(q=>q[0]==='pointerup').forEach(q=>q[1](p,[])); return GW.Buildings.WELL.info.text.slice(0,30)}"""
    print(E(tap)); print(E(tap))
    time.sleep(0.9); pg.screenshot(path=OUT+'/curtain.png')
    for k in range(8): time.sleep(0.5); E("()=>__step(300)")
    print(E("()=>[GW.Under.current(), GW.Interior.current()]"))
    b.close()
