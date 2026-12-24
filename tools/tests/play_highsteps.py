"""Plays v50 through at phone size: the great kite, the flight, Mizzle, the four levers and four perches, the real weather at home (and
that the village gets its own back), three rooms, three clues, the way down, egg reset."""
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
    E("()=>{window.__eg=[]; const sc=__gwScene; const ce=sc.collectEgg.bind(sc); sc.collectEgg=id=>{__eg.push(id); return ce(id);}; __step(500); sc.timeOfDay=0.5; ['feather','named'].forEach(k=>GW.East.set(k)); localStorage.setItem('griffinwood-boat-v1','Plan B'); ['view','sailed','br1','br2','br3','kite','wind'].forEach(k=>GW.East.set(k)); localStorage.setItem('griffinwood-kite-v1',JSON.stringify({shape:'moon',a:2,b:5,tail:'bells'}));}"); errs.clear()
    def step(t=2.6):
        for i in range(int(t*2)): time.sleep(0.5); E("()=>__step(300)")
    def T(t): E("t=>{__gwScene.timeOfDay=t; __step(900); __step(900)}",t)
    def room(): return E("()=>GW.Interior.isOpen()?GW.Interior.current():null")
    def click(z,m='HighSteps'): return E("([z,m])=>{const M=GW[m],q=M._zones().find(q=>q.id===z); if(!q) return 'NOZONE'; if(q.off) return 'OFF'; const hit=M._click((q.x0+q.x1)/2,(q.y0+q.y1)/2); return (hit===z?'':'['+hit+'] ')+(M._state().lastSaid||'')}",[z,m])
    def tapw(x,y): E("([x,y])=>{const P={x:x,y:y,isDown:false,worldX:x,worldY:y}; __inH.filter(q=>q[0]==='pointerdown').forEach(q=>q[1](P,[])); __inH.filter(q=>q[0]==='pointerup').forEach(q=>q[1](P,[]));}",[x,y])
    def boat(): x,y=E("()=>{const p=GW.Sail.BOAT; return [(p[0]-p[1])*32,(p[0]+p[1])*16-40]}"); tapw(x,y)
    def eggs(): return E("()=>__eg")
    def has(k): return E("k=>GW.East.has(k)",k)
    def leave(i): E("i=>{const sc=__mgr.active, q=sc.art.statics.find(s=>s.id===i); q.fn(sc,q)}",i); step(1.6)
    def stat(i,n=1): return E("([i,n])=>{const sc=__mgr.active; const st=sc.art.statics.filter(s=>s.fn&&!s.stop); let q=i==='FIRST'?st.find(s=>s.first):st.find(s=>s.id===i); for(let k=0;k<n;k++) q.fn(sc,q); __step(300); return st.length}",[i,n])
    def person(j,n=3): E("([j,n])=>{const sc=__mgr.active; for(let k=0;k<n;k++){ const v=sc.people[j]; sc.sayP(v,v.pd.lines.click[0]); } __step(200)}",[j,n])
    # building the great kite, in Highstring
    WS='Windsteps'; boat(); time.sleep(.3); ok('four stops, the top one locked',pg.locator('#gw-sailto [data-stop]').count()==4 and pg.locator('#gw-sailto [data-stop="HighSteps"]').is_disabled()); pg.locator('#gw-sailto [data-stop="Windsteps"]').click(); step(4); ok('in Highstring',E("()=>GW.Windsteps.active()")); T(0.5)
    click('washing',WS); click('bamboo',WS); ok('nothing handed out before the note',not has('gk-sail') and not has('gk-frame')); ok('no kite yet',click('great-kite',WS)=='OFF')
    s=click('stairs',WS); ok('the note asks for three things','SAIL' in s and 'ROPE' in s and 'BAMBOO' in s,s); s=click('washing',WS); ok('the bedsheet',has('gk-sail') and not s.startswith('['),s); s=click('stairs',WS); ok('still needs two','SAIL' not in s and 'ROPE' in s,s); click('who-skein',WS); ok('the rope',has('gk-rope')); s=click('bamboo',WS); ok('the bamboo',has('gk-frame') and not s.startswith('['),s); click('stairs',WS); ok('great-kite',has('gk') and 'great-kite' in eggs()); step(5)
    s=click('great-kite',WS); ok('hold on',not s.startswith('['),s); time.sleep(2.2); pg.screenshot(path=OUT+'/flight_phone.png'); step(5); ok('up',E("()=>GW.HighSteps.active()&&!GW.Windsteps.active()")); ok('first-flight','first-flight' in eggs())
    # the tower
    T(0.45); s=click('big-door'); ok('knock','very-big-door' in eggs() and not s.startswith('['),s); click('small-steps'); ok('clue: small steps',E("()=>GW.EastMystery.has('small-steps')"))
    for z in ['perch2','perch3','perch4']: s=click(z); ok('hidden: '+z,not has('p1') and ('cloud' in s or 'Cloud' in s),s)
    ok('perch 1 wants sun','shadow' in click('perch1') and not has('p1')); ok('no gold light yet','gold-gap' not in eggs() and click('aerie')!='' and 'gold-gap' not in eggs())
    click('door-corner'); step(1.2); ok('corner',room()=='high-corner'); ok('Mizzle is out',E("()=>__mgr.active.people[0].away")); E("()=>{const sc=__mgr.active; for(let k=0;k<3;k++) sc.art.statics.filter(s=>s.fn&&!s.stop).forEach(s=>s.fn(sc,s)); __step(300)}"); ok('day one','diary-day-one' in eggs())
    def go(i,r): E("i=>{const sc=__mgr.active, q=sc.art.statics.find(s=>s.id===i); q.fn(sc,q)}",i); step(2); ok('to '+str(r),room()==r,room())
    go('ladder-up','high-engine'); stat('lever-rain'); ok('levers are pinned until you meet Mizzle',E("()=>GW.HighSteps.weather()")=='calm'); go('engine-door','high-corner'); go('corner-door',None)
    s=click('mizzle'); ok('hello, Mizzle',has('mizzle') and 'Mizzle' in s,s); [click('mizzle') for _ in range(4)]; T(0.7); ok('in for the evening',click('mizzle')=='OFF'); click('door-corner'); step(1.2); ok('Mizzle is in',not E("()=>__mgr.active.people[0].away")); person(0,4); ok('mizzle-tales','mizzle-tales' in eggs()); go('corner-door',None); T(0.45)
    # four levers, four perches, and real weather at home
    def lever(k): click('door-corner'); step(1.2); go('ladder-up','high-engine'); stat('lever-'+k); st=E("()=>GW.Weather.state().forced"); go('engine-door','high-corner'); go('corner-door',None); return st
    for n,(k,f) in enumerate([('sun','clear'),('rain','rain'),('fog','fog'),('wind','fog')],1):
        st=lever(k); ok(k+' reaches Griffinwood' if k!='wind' else 'wind leaves the village alone',st==f,st); s=click(f'perch{n}'); ok(f'perch {n} points the way',has(f'p{n}') and not s.startswith('['),s); step(1)
        if n==3: ok('fourth waits for wind','swing' not in s)
    ok('four-perches','four-perches' in eggs() and has('gold')); ok('rain-at-home','rain-at-home' in eggs()); click('aerie'); ok('gold-gap','gold-gap' in eggs()); [click('trout') for _ in range(3)]; ok('cloud-trout','cloud-trout' in eggs()); [click(z) for z in ('cock','mouse','tower','pictures')]
    E("()=>{GW.HighSteps.setWeather('rain'); __step(3000)}"); ok('it really rains',E("()=>GW.Weather.now()") in ('rain','snow')); E("()=>{GW.HighSteps.W.until=1; GW.HighSteps.watch()}"); ok('and the village gets its own weather back',E("()=>GW.Weather.state().forced")==None)
    E("()=>{const r=GW.Festival.running; GW.Festival.running=()=>true; window.__fr=GW.HighSteps.setWeather('rain'); GW.Festival.running=r;}"); ok('never on lantern night',E("()=>__fr")=='festival' and E("()=>GW.Weather.state().forced")==None)
    click('door-corner'); step(1.2); go('ladder-up','high-engine'); E("()=>{const sc=__mgr.active; sc.art.statics.filter(s=>s.fn&&!s.stop&&!/lever/.test(s.id||'')).forEach(s=>s.fn(sc,s))}"); go('stair-up','high-top'); E("()=>{const sc=__mgr.active; sc.art.statics.filter(s=>s.fn&&!s.stop).forEach(s=>s.fn(sc,s))}"); go('top-door','high-engine'); go('engine-door','high-corner'); go('corner-door',None); ok('nine clues',E("()=>GW.EastMystery.has('small-house')&&GW.EastMystery.has('one-set-west')"))
    # the same owl indoors and out, and only one of them
    same=E("""()=>{const F=GW.HighArt.mizzle().frames,S=GW.HighSteps._state(); const m=S.miz.keys.idle[0], T=__gwScene.textures.get(m).getSourceImage(); GW.Interior.go('high-corner'); __step(900); const c=__mgr.active.people[0].pd.look.custom('idle','down',0).c; const px=k=>{const o=document.createElement('canvas');o.width=k.width;o.height=k.height;const g=o.getContext('2d');g.drawImage(k,0,0);return Array.from(g.getImageData(0,0,k.width,k.height).data).join()}; const r=px(T)===px(c); GW.Interior.close(); __step(1500); return r;}"""); ok('the same Mizzle indoors and out',same)
    two=[]
    for t in [0.05,0.25,0.33,0.5,0.6,0.8]:
        T(t); o=E("()=>GW.HighSteps.list().length"); i=E("()=>{GW.Interior.go('high-corner'); __step(900); const r=__mgr.active.people.filter(v=>!v.away).length; GW.Interior.close(); __step(1500); return r}"); two+=[t] if o+i!=1 else []
    ok('exactly one Mizzle, always',two==[],two)
    # down again, and home
    T(0.45); click('great-kite'); time.sleep(.3); ok('the top stop is open now',pg.locator('#gw-sailto [data-stop="HighSteps"]').count()==1); pg.screenshot(path=OUT+'/sailto50_phone.png'); pg.locator('#gw-sailto [data-stop="Windsteps"]').click(); step(5); ok('down to Highstring',E("()=>GW.Windsteps.active()&&!GW.HighSteps.active()")); click('boat',WS); time.sleep(.3); pg.locator('#gw-sailto [data-stop="HighSteps"]').click(); step(5); ok('and up again',E("()=>GW.HighSteps.active()")); click('great-kite'); time.sleep(.3); pg.locator('#gw-sailto [data-stop="home"]').click(); step(4); ok('home',not E("()=>GW.HighSteps.active()")); boat(); time.sleep(.3); pg.locator('#gw-sailto [data-stop="HighSteps"]').click(); step(4); ok('all the way from home',E("()=>GW.HighSteps.active()")); click('great-kite'); time.sleep(.3); pg.locator('#gw-sailto [data-stop="home"]').click(); step(4)
    new=['great-kite','first-flight','very-big-door','mizzle-tales','rain-at-home','diary-day-one','cloud-trout','four-perches','gold-gap']; g=eggs(); ok('all 9 new eggs',all(n in g for n in new),[n for n in new if n not in g]); ok('in the eastern book',set(E("ns=>ns.map(n=>GW.Journal.regionOf(n))",new))=={'east'})
    d=E("()=>{const c=GW.Journal.bestiary(), n={}; c.forEach(x=>n[x.id]=(n[x.id]||0)+1); return [c.length,Object.keys(n).filter(i=>n[i]>1),c.filter(x=>['cloud-trout','weathercock','thunder-mouse'].includes(x.id)&&x.seen).length]}"); ok('bestiary 134, no duplicates, 3 seen',d==[134,[],3],d)
    E("()=>{GW.HighSteps.setWeather('fog'); GW.Journal.reset('eggs')}"); ok('egg reset hands the weather back',E("()=>GW.Weather.state().forced")==None); time.sleep(1.5); pg.wait_for_function('window.__ready',timeout=90000); ok('egg reset: kite in pieces, way up closed',E("()=>!GW.East.has('gk')&&!GW.East.has('gk-ask')&&!GW.East.has('flown')&&!GW.East.has('p1')"))
    print('page errs',list(dict.fromkeys(errs))[:6]); print('FAILED',bad); b.close()
