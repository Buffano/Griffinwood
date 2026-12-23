"""Plays v47 through: rockfall, lamps, Mill Lane, the wheel, the fountain, every railway stop, the village station, the cellar from both ends."""
from _paths import HERE, REPO, OUT
import mimetypes, time
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,c,x=''):
    print('ok  ' if c else 'FAIL',n,x if not c else '');  bad.append(n) if not c else None
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':760}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:300])); pg.on('console',lambda m: errs.append(m.text[:300]) if m.type in ('error','warning') and 'willRead' not in m.text else None)
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose4.js').read(),content_type='application/javascript')
        path=u.split('x.test/')[1].split('?')[0] or 'index.html'
        try: r.fulfill(body=open(REPO+'/'+path,'rb').read(),content_type=mimetypes.guess_type(path)[0])
        except FileNotFoundError: r.fulfill(status=404,body='')
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=90000); E=pg.evaluate
    E("()=>{window.__eg=[]; const sc=__gwScene; const ce=sc.collectEgg.bind(sc); sc.collectEgg=id=>{__eg.push(id); return ce(id);}; __step(500); sc.timeOfDay=0.45;}"); errs.clear()
    def step(t=2.6):
        for i in range(int(t*2)): time.sleep(0.5); E("()=>__step(300)")
    def cur(): return E("()=>[GW.Under.current(), GW.Interior.isOpen()?GW.Interior.current():null]")
    def click(m,z): return E("([m,z])=>{const M=GW[m],q=M._zones().find(q=>q.id===z); if(!q) return 'NOZONE'; if(q.off) return 'OFF'; M._click((q.x0+q.x1)/2,(q.y0+q.y1)/2); return M._state().lastSaid||''}",[m,z])
    def statics(n=3): return E("n=>{__step(1500); const sc=__mgr.active; sc.art.statics.filter(s=>s.fn&&!s.stop).forEach(s=>{for(let i=0;i<n;i++) s.fn(sc,s);}); __step(500); return (sc.people||[]).length}",n)
    def exit(i): E("i=>{const sc=__mgr.active, q=sc.art.statics.find(s=>s.id===i); q.fn(sc,q)}",i); step(1.6)
    def stop(s): pg.locator(f'#gw-rail [data-stop="{s}"]').click()
    eggs=lambda: E("()=>__eg")
    ok('station hidden, not tappable', E("()=>{const h=GW.Rail.hit(); return !GW.Rail.open()&&!GW.Rail.at(h.cx,h.cy)}"))
    E("()=>{['well','vault','library'].forEach(w=>GW.Under.find(w)); GW.Under.down('well')}"); step(3)
    click('Crossways','cart'); step(); ok('old line: straight to the Glowcaps',cur()[0]=='Glowcap',cur()); ok('no stop card yet',pg.locator('#gw-rail').count()==0)
    E("()=>{GW.Under.setFlag('streets'); GW.RoadTrip.hopTo('Glowcap','OldStreets','Glowcap>OldStreets','east')}"); step(3)
    ok('rockfall in the dark','ROCKFALL' in click('OldStreets','north')); step(); ok('still in the streets',cur()[0]=='OldStreets',cur())
    click('OldStreets','door-old-miller'); step(1); ok("miller's door stiff",cur()[1] is None,cur())
    for i in range(8): click('OldStreets','lamp%d'%i)
    click('OldStreets','door-old-miller'); step(1); ok("miller's house opens",cur()[1]=='old-miller',cur()); statics(); exit('miller-door'); ok('back out',cur()==['OldStreets',None],cur())
    click('OldStreets','north'); step(3); ok('Mill Lane',cur()[0]=='MillLane',cur())
    pg.screenshot(path=OUT+'/panel_phone.png')
    ok('tunnel full','dark water' in click('MillLane','water-tunnel')); click('MillLane','cart'); ok('line waits for the wheel',pg.locator('#gw-rail').count()==0)
    ok('brake says water first','WATER FIRST' in click('MillLane','brake')); click('MillLane','gate-loaf')
    click('MillLane','grate'); click('MillLane','grate')
    for z in ['gate-loaf','gate-sun','gate-loaf','gate-fish','gate-sun']: click('MillLane',z)
    ok('wrong order resets, right order opens',E("()=>GW.Under.flag('sluices')")); ok('wheel still held',not E("()=>GW.MillLane.running()"))
    click('MillLane','brake'); step(3); ok('the wheel turns',E("()=>GW.MillLane.running()"))
    click('MillLane','sign'); click('MillLane','sign'); click('MillLane','vole'); click('MillLane','door-old-mill'); step(1); ok('old mill',cur()[1]=='old-mill',cur()); statics(); exit('mill-door')
    click('MillLane','water-tunnel'); step(1); ok('cellar by the tunnel',cur()[1]=='garden-cellar',cur()); statics(4); exit('cellar-stair'); ok('stair just talks from this side',cur()[1]=='garden-cellar',cur()); exit('cellar-tunnel'); ok('back in Mill Lane',cur()==['MillLane',None],cur())
    click('MillLane','cart'); time.sleep(.3); pg.screenshot(path=OUT+'/rail_phone.png'); ok('four stops',pg.locator('#gw-rail [data-stop]').count()==5)
    stop('Crossways'); step(3); ok('rail to the Crossways',cur()[0]=='Crossways',cur()); ok('card goes away',pg.locator('#gw-rail').count()==0)
    E("()=>{__gwScene.timeOfDay=0.4; __step(200)}"); bl=click('Crossways','burrowby'); ok('Burrowby is proud',any(w in bl for w in ('Four stops','Griffinwood service','station by the fountain')),bl); click('Crossways','cart'); stop('Glowcap'); step(3); ok('rail to the Glowcaps',cur()[0]=='Glowcap',cur())
    click('Glowcap','cart'); stop('village'); step(3); ok('up to the village',cur()==[None,None],cur())
    E("()=>{const h=GW.Rail.hit(); window.__t=()=>{const P={x:h.cx,y:h.cy,isDown:false,worldX:h.cx,worldY:h.cy}; __inH.filter(q=>q[0]==='pointerdown').forEach(q=>q[1](P,[])); __inH.filter(q=>q[0]==='pointerup').forEach(q=>q[1](P,[]));}; __t();}"); step(1)
    ok('the bell','about-now' in eggs()); E("()=>__t()"); time.sleep(.3); ok('tap again: where to',pg.locator('#gw-rail').count()==1); stop('MillLane'); step(4); ok('village to Mill Lane by rail',cur()[0]=='MillLane',cur())
    click('MillLane','arch'); step(3); ok('back to the streets',cur()[0]=='OldStreets',cur()); click('OldStreets','basin')
    E("()=>GW.Under.up('well')"); step(2)
    E("()=>{try{GW.LazyIsles.ensure('north');GW.LazyIsles.ensure('forest')}catch(e){} GW.North.enter({fade:false}); __step(500); GW.Garden.enter({fade:false}); __step(500)}")
    click('Garden','stairs') if False else E("()=>{const z=GW.Garden._state().zones.find(z=>z.id==='stairs'); z.act(z)}"); step(1.6); ok('cellar by the garden stair',cur()[1]=='garden-cellar',cur()); exit('cellar-tunnel'); ok('tunnel just talks from this side',cur()[1]=='garden-cellar',cur()); exit('cellar-stair'); ok('back in the garden',E("()=>GW.Garden.active()&&!GW.Interior.isOpen()"))
    new=['mill-lane-tidied','wheel-turns','about-now','fountain-below','first-flour','paper-windmill','work-song','pickled-moonlight']; g=eggs(); ok('all 8 new eggs',all(n in g for n in new),[n for n in new if n not in g])
    ok('every egg has a book',E("ns=>ns.map(n=>GW.Journal.regionOf(n))",new)==['under','under','griffinwood','under','under','under','quay','quay'],E("ns=>ns.map(n=>GW.Journal.regionOf(n))",new))
    d=E("()=>{const c=GW.Journal.bestiary().map(x=>x.id), n={}; c.forEach(i=>n[i]=(n[i]||0)+1); return [c.length,Object.keys(n).filter(i=>n[i]>1)]}"); ok('bestiary 125, no duplicates',d==[125,[]],d)
    sn=E("()=>GW.Journal.bestiary().filter(c=>['flour-vole','sluice-snail','jar-shrimp'].includes(c.id)).map(c=>[c.id,c.seen])"); ok('new creatures seen',all(x[1] for x in sn),sn)
    pg.reload(); pg.wait_for_function('window.__ready',timeout=90000); ok('kept after a reload',E("()=>GW.Rail.open()&&GW.MillLane.running()"))
    E("()=>GW.Journal.reset('eggs')"); time.sleep(1.5); pg.wait_for_function('window.__ready',timeout=90000); ok('egg reset stops the wheel, so its egg can be found again',E("()=>!GW.Under.flag('wheel')&&!GW.Under.flag('lit')"))
    print('page errs',list(dict.fromkeys(errs))[:6]); print('FAILED',bad); b.close()
