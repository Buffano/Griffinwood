"""Plays v49 through at phone size: the way east, three bridges, the kite, the yak, three stories, three clues, home, the kite at the
dock, egg reset. Also checks that every character is the same drawing indoors and out, and never in two places at once."""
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
    E("()=>{window.__eg=[]; const sc=__gwScene; const ce=sc.collectEgg.bind(sc); sc.collectEgg=id=>{__eg.push(id); return ce(id);}; __step(500); sc.timeOfDay=0.5; ['feather','named'].forEach(k=>GW.East.set(k)); localStorage.setItem('griffinwood-boat-v1','Plan B');}"); errs.clear()
    def step(t=2.6):
        for i in range(int(t*2)): time.sleep(0.5); E("()=>__step(300)")
    def T(t): E("t=>{__gwScene.timeOfDay=t; __step(900); __step(900)}",t)
    def room(): return E("()=>GW.Interior.isOpen()?GW.Interior.current():null")
    def click(z,m='Windsteps'): return E("([z,m])=>{const M=GW[m],q=M._zones().find(q=>q.id===z); if(!q) return 'NOZONE'; if(q.off) return 'OFF'; const hit=M._click((q.x0+q.x1)/2,(q.y0+q.y1)/2); return (hit===z?'':'['+hit+'] ')+(M._state().lastSaid||'')}",[z,m])
    def tapw(x,y): E("([x,y])=>{const P={x:x,y:y,isDown:false,worldX:x,worldY:y}; __inH.filter(q=>q[0]==='pointerdown').forEach(q=>q[1](P,[])); __inH.filter(q=>q[0]==='pointerup').forEach(q=>q[1](P,[]));}",[x,y])
    def boat(): x,y=E("()=>{const p=GW.Sail.BOAT; return [(p[0]-p[1])*32,(p[0]+p[1])*16-40]}"); tapw(x,y)
    def eggs(): return E("()=>__eg")
    def has(k): return E("k=>GW.East.has(k)",k)
    def leave(i): E("i=>{const sc=__mgr.active, q=sc.art.statics.find(s=>s.id===i); q.fn(sc,q)}",i); step(1.6)
    def stat(i,n=1): return E("([i,n])=>{const sc=__mgr.active; const st=sc.art.statics.filter(s=>s.fn&&!s.stop); let q=i==='FIRST'?st.find(s=>s.first):st.find(s=>s.id===i); for(let k=0;k<n;k++) q.fn(sc,q); __step(300); return st.length}",[i,n])
    def person(j,n=3): E("([j,n])=>{const sc=__mgr.active; for(let k=0;k<n;k++){ const v=sc.people[j]; sc.sayP(v,v.pd.lines.click[0]); } __step(200)}",[j,n])
    # the way there (somebody who found the highest nest before v49 can go at once)
    ok('an old save opens the way',E("()=>{const k='griffinwood-eggs-v1',o=localStorage.getItem(k); const a=GW.Sail.windsOpen(); localStorage.setItem(k,JSON.stringify(['highest-nest'])); const b=GW.Sail.windsOpen(); if(o==null) localStorage.removeItem(k); else localStorage.setItem(k,o); return !a&&b}"))
    boat(); step(4); ok('before the view, straight to Emberdown',E("()=>GW.Emberdown.active()")); ok('no travel card yet',pg.locator('#gw-sailto').count()==0)
    E("()=>GW.Interior.go('ember-high')"); step(1); E("()=>{const sc=__mgr.active; sc.art.statics.filter(s=>s.fn&&!s.stop).forEach(s=>s.fn(sc,s))}"); ok('looked east',has('view')); leave('high-door')
    click('boat','Emberdown'); time.sleep(.3); ok('three places',pg.locator('#gw-sailto [data-stop]').count()==3); pg.screenshot(path=OUT+'/sailto_phone.png'); pg.locator('#gw-sailto [data-stop="Windsteps"]').click(); step(4); ok('on the Windsteps',E("()=>GW.Windsteps.active()&&!GW.Emberdown.active()"))
    # nothing past the landing is in reach
    for z in ['door-tea','door-loft','perch','door-wind','moth','stairs']: s=click(z); ok('out of reach: '+z,room() is None and ('air in between' in s or 'Too far to jump' in s),s)
    ok('third bridge waits','air' in click('br3') or 'jump' in click('br3'))
    def bridge(z,gaps):
        click(z); time.sleep(.3); ok(z+' card',pg.locator('#gw-bridge [data-plank]').count()==5); bx=pg.locator('#gw-bridge [data-plank]').last.bounding_box(); ok(z+' fits the phone',bx['y']+bx['height']<=760,bx)
        if z=='br1': pg.locator('#gw-bridge [data-plank="2"]').click(); ok('wrong plank',not has('br1') and 'Too short' in pg.locator('#gw-bridge').inner_text() or 'Not long' in pg.locator('#gw-bridge').inner_text()); pg.screenshot(path=OUT+'/bridge_phone.png')
        for g in gaps: pg.locator(f'#gw-bridge [data-plank="{g}"]').click()
        time.sleep(1.8); ok(z+' mended',has(z) and pg.locator('#gw-bridge').count()==0)
    bridge('br1',[4,2,6]); ok('order','One at a time' in click('br3')); bridge('br2',[5,3,6]); ok('not yet',('bridge-mender') not in eggs()); bridge('br3',[3,6,4]); ok('bridge-mender','bridge-mender' in eggs())
    # the yak needs a kite
    click('door-wind'); step(1); ok('wind-door',room()=='wind-door',room()); stat('yak',4); ok('no kite, no flying',not has('wind')); leave('wind-out')
    click('door-loft'); step(1); ok('loft',room()=='wind-loft'); stat('FIRST'); time.sleep(.3); ok('builder',pg.locator('#gw-kite').count()==1); pg.locator('#gw-kite [data-shape="fish"]').click(); pg.locator('#gw-kite [data-a="4"]').click(); pg.locator('#gw-kite [data-tail="socks"]').click(); pg.screenshot(path=OUT+'/kite_phone.png'); bx=pg.locator('#gw-kite-done').bounding_box(); ok('done button on screen',bx['y']+bx['height']<=760,bx); pg.locator('#gw-kite-done').click(); step(1); ok('kite built',has('kite') and E("()=>GW.Kite.get().shape")=='fish')
    ok('Bristle in',E("()=>!__mgr.active.people[0].away")); person(0); ok('his story',has('story-bristle')); leave('loft-door')
    click('door-tea'); step(1); ok('teahouse',room()=='wind-teahouse'); ok('Persimmon in, Paprika out',E("()=>__mgr.active.people.map(v=>v.away)")==[False,True]); E("()=>{const sc=__mgr.active; sc.art.statics.filter(s=>s.fn&&!s.stop).forEach(s=>s.fn(sc,s)); __step(300)}"); ok('ginkgo and the knot','ginkgo-tail' in eggs() and E("()=>GW.EastMystery.has('claw-knot')")); person(0); ok('her story',has('story-persimmon')); ok('not three yet','three-stories' not in eggs()); leave('tea-door')
    T(0.5); [click('who-paprika') for _ in range(3)]; ok('third story','three-stories' in eggs() and E("()=>GW.EastMystery.has('going-up')"),click('who-paprika'))
    click('perch'); ok('first look only','old-perch' not in eggs()); click('perch'); ok('sat','old-perch' in eggs() and E("()=>GW.EastMystery.has('looking-back')")); click('moth'); [click(z) for z in ('hare','tea','loft','home','hut','washing','mypole','kite0','kite1','kite3','kite4','peak','peak0','stairs','who-skein')]
    ok('taps land where they should',all(not click(z).startswith('[') for z in ('door-tea','door-loft','moth','perch','door-wind','br1','br2','br3','boat','washing','stairs','mypole') if (E("()=>{if(GW.Interior.isOpen())GW.Interior.close(); GW.Sail.close(); __step(1500)}") or True)),[(z,click(z)[:24]) for z in ('moth','perch','br1','br2','br3','washing','stairs','mypole')]); E("()=>{if(GW.Interior.isOpen())GW.Interior.close(); GW.Sail.close(); __step(1500)}"); step(1)
    # wake the yak
    click('door-wind'); step(1.5); ok('in again',room()=='wind-door'); stat('yak',1); ok('one tap is not enough',not has('wind')); stat('yak',2); ok('sneeze',has('wind') and 'yak-sneeze' in eggs()); step(9); ok('blown out of the cave',room() is None and E("()=>GW.Windsteps.active()")); ok('the yak naps','arm goes in' in click('yak'),click('yak'))
    # same drawing indoors and out; one place at a time
    same=E("""()=>{const sc=__gwScene,S=GW.Windsteps._state(),out={}; Object.keys(GW.WindArt.LOOKS).forEach(id=>{ const a=S.who[id]; const T=sc.textures.get(a.key), src=T.getSourceImage(), draw=GW.RoadTrip.roomPerson(()=>GW.WindArt.LOOKS[id]); let ok=true; ['idle-down-0','walk-left-2','idle-up-1','sit-0'].forEach(n=>{ const f=T.get(n), q=n.split('-'), F=q[0]==='sit'?draw('sit','down',0):draw(q[0],q[1],+q[2]); const c=document.createElement('canvas'); c.width=26;c.height=36; const g=c.getContext('2d'); g.drawImage(src,f.cutX,f.cutY||0,26,36,0,0,26,36); const A=g.getImageData(0,0,26,36).data,B=F.c.getContext('2d').getImageData(0,0,26,36).data; for(let i=0;i<A.length;i++) if(A[i]!==B[i]) ok=false; }); out[id]=ok; }); return out;}"""); ok('same indoors and out',all(same.values()) and len(same)==5,same)
    two=[]
    for t in [0.05,0.3,0.39,0.5,0.59,0.7,0.77,0.85]:
        T(t); o=E("()=>GW.Windsteps.list().map(x=>x.id)")
        for z,r in (('door-loft','wind-loft'),('door-tea','wind-teahouse')):
            E("r=>{GW.Interior.go(r); __step(900)}",r); i=E("()=>__mgr.active.people.filter(v=>!v.away).map(v=>v.pd.name)"); two+=[(t,n) for n in i if n.split()[-1].lower() in o]; E("()=>{GW.Interior.close(); __step(1500)}")
    ok('nobody in two places',two==[],two)
    # home
    T(0.5); E("()=>GW.Sail.close()"); click('boat'); time.sleep(.3); pg.locator('#gw-sailto [data-stop="home"]').click(); step(4); ok('home',not E("()=>GW.Windsteps.active()")); x,y=E("()=>{const p=GW.Kite.POST; return [(p[0]-p[1])*32,(p[0]+p[1])*16-p[2]*2-40]}"); tapw(x,y); ok('kite at the dock','home-kite' in eggs())
    boat(); time.sleep(.3); ok('the card at home',pg.locator('#gw-sailto [data-stop]').count()==3); E("()=>GW.Sail.close()")
    new=['bridge-mender','kite-maker','sock-tail','yak-sneeze','three-stories','ginkgo-tail','not-a-kite','old-perch','home-kite']; g=eggs(); ok('all 9 new eggs',all(n in g for n in new),[n for n in new if n not in g]); ok('in the eastern book',set(E("ns=>ns.map(n=>GW.Journal.regionOf(n))",new))=={'east'})
    d=E("()=>{const c=GW.Journal.bestiary(), n={}; c.forEach(x=>n[x.id]=(n[x.id]||0)+1); return [c.length,Object.keys(n).filter(i=>n[i]>1),c.filter(x=>['cloud-yak','paper-moth','step-hare'].includes(x.id)&&x.seen).length]}"); ok('bestiary 131, no duplicates, 3 seen',d==[131,[],3],d)
    E("()=>GW.Journal.open('east')"); time.sleep(.8); pg.screenshot(path=OUT+'/journal49_phone.png'); E("()=>GW.Journal.close()")
    E("()=>GW.Journal.reset('eggs')"); time.sleep(1.5); pg.wait_for_function('window.__ready',timeout=90000); ok('egg reset: bridges down, wind gone, kite kept',E("()=>!GW.East.has('br1')&&!GW.East.has('wind')&&!GW.East.has('kite')&&GW.Kite.get().shape==='fish'&&GW.Sail.name()==='Plan B'"))
    print('page errs',list(dict.fromkeys(errs))[:6]); print('FAILED',bad); b.close()
