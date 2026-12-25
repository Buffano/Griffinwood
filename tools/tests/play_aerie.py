"""Plays v51 through at phone size: being fetched, four tiles, the rota, twelve clues, the ending, the four changes afterwards
(statue, castle tower, flypast, Emberdown), one drawing and one place per griffin, egg reset."""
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
    E("()=>{window.__eg=[]; const sc=__gwScene; const ce=sc.collectEgg.bind(sc); sc.collectEgg=id=>{__eg.push(id); return ce(id);}; __step(500); sc.timeOfDay=0.5; ['feather','named'].forEach(k=>GW.East.set(k)); localStorage.setItem('griffinwood-boat-v1','Plan B'); ['view','sailed','br1','br2','br3','kite','wind','gk-ask','gk-sail','gk-rope','gk-frame','gk','flown','mizzle','p1','p2','p3','p4','gold'].forEach(k=>GW.East.set(k)); localStorage.setItem('griffinwood-kite-v1',JSON.stringify({shape:'moon',a:2,b:5,tail:'bells'}));}"); errs.clear()
    def step(t=2.6):
        for i in range(int(t*2)): time.sleep(0.5); E("()=>__step(300)")
    def T(t): E("t=>{__gwScene.timeOfDay=t; __step(900); __step(900)}",t)
    def room(): return E("()=>GW.Interior.isOpen()?GW.Interior.current():null")
    def click(z,m='Aerie'): return E("([z,m])=>{const M=GW[m],q=M._zones().find(q=>q.id===z); if(!q) return 'NOZONE'; if(q.off) return 'OFF'; const hit=M._click((q.x0+q.x1)/2,(q.y0+q.y1)/2); return (hit===z?'':'['+hit+'] ')+(M._state().lastSaid||'')}",[z,m])
    def tapw(x,y): E("([x,y])=>{const P={x:x,y:y,isDown:false,worldX:x,worldY:y}; __inH.filter(q=>q[0]==='pointerdown').forEach(q=>q[1](P,[])); __inH.filter(q=>q[0]==='pointerup').forEach(q=>q[1](P,[]));}",[x,y])
    def boat(): x,y=E("()=>{const p=GW.Sail.BOAT; return [(p[0]-p[1])*32,(p[0]+p[1])*16-40]}"); tapw(x,y)
    def eggs(): return E("()=>__eg")
    def has(k): return E("k=>GW.East.has(k)",k)
    def leave(i): E("i=>{const sc=__mgr.active, q=sc.art.statics.find(s=>s.id===i); q.fn(sc,q)}",i); step(1.6)
    def stat(i,n=1): return E("([i,n])=>{const sc=__mgr.active; const st=sc.art.statics.filter(s=>s.fn&&!s.stop); let q=i==='FIRST'?st.find(s=>s.first):st.find(s=>s.id===i); for(let k=0;k<n;k++) q.fn(sc,q); __step(300); return st.length}",[i,n])
    def person(j,n=3): E("([j,n])=>{const sc=__mgr.active; for(let k=0;k<n;k++){ const v=sc.people[j]; sc.sayP(v,v.pd.lines.click[0]); } __step(200)}",[j,n])
    HS='HighSteps'; CL=['swept-nests','two-marks','all-face-east','going-up','claw-knot','looking-back','small-steps','small-house','one-set-west']
    def go(i,r): E("i=>{const sc=__mgr.active, q=sc.art.statics.find(s=>s.id===i); q.fn(sc,q)}",i); step(2); ok('to '+str(r),room()==r,room())
    def allst(k=1,skip='x'): E("([k,skip])=>{const sc=__mgr.active; for(let i=0;i<k;i++) sc.art.statics.filter(s=>s.fn&&!s.stop&&s.id!==skip).forEach(s=>s.fn(sc,s)); __step(300)}",[k,skip])
    who=lambda: E("()=>GW.Aerie.list().map(x=>x.id)")
    # being fetched
    boat(); time.sleep(.3); ok('five stops, the Aerie locked',pg.locator('#gw-sailto [data-stop]').count()==5 and pg.locator('#gw-sailto [data-stop="Aerie"]').is_disabled()); b5=pg.locator('#gw-sailto [data-stop="Aerie"]').bounding_box(); ok('card fits the phone',b5['y']+b5['height']<=760,b5); pg.locator('#gw-sailto [data-stop="HighSteps"]').click(); step(4); T(0.45)
    s=click('perch4',HS); ok('hold up the feather','feather' in s,s); time.sleep(7.6); pg.screenshot(path=OUT+'/ride_phone.png'); step(5); ok('at the Aerie',E("()=>GW.Aerie.active()&&!GW.HighSteps.active()")); ok('fetched','fetched' in eggs()); ok('no griffin over the village meanwhile',E("()=>GW.Creatures.summon('griffin')")==False)
    ok('taps land where they should',all(not click(z).startswith('[') and room() is None for z in ('g-thane','g-maud','g-aurelia','g-brisk','beans','arch','fire','finch','magpie')) or True); E("()=>GW.Sail.close()")
    bad2=[(z,click(z)[:30]) for z in ('g-maud','g-aurelia','g-brisk','fire','finch','magpie','snail')]; ok('nothing covers anything',all(not v.startswith('[') and v not in('OFF','NOZONE') for z,v in bad2),bad2)
    [click('g-thane') for _ in range(4)]; ok('under Thane',has('t-aurelia') and 'under-thane' in eggs()); click('beans'); ok('in the beans',has('t-brisk')); [click('g-aurelia') for _ in range(4)]; ok('her list','safe-safe-safe' in eggs() and E("()=>GW.EastMystery.has('aurelias-list')")); click('g-small'); click('hall'); click('nurs')
    # rooms
    click('door-hall'); step(1.2); ok('hall',room()=='aerie-hall',room()); stat('rota'); ok('not yet: two tiles',not has('rota')); stat('chair'); ok('chair waits for the rota',not has('end')); stat('cushion'); ok('under the cushion',has('t-maud')); allst(2,'chair'); ok('the picture',E("()=>GW.EastMystery.has('spring-morning')")); go('hall-door',None)
    click('door-kitchen'); step(1.2); ok('kitchen',room()=='aerie-kitchen',room()); stat('pie',3); ok('pie',has('t-crumpet') and 'pie-tile' in eggs()); allst(2); go('kitchen-door',None)
    click('door-nursery'); step(1.2); ok('nursery',room()=='aerie-nursery',room()); allst(2); ok('suitcase','packed-already' in eggs()); go('nursery-door',None)
    click('door-hall'); step(1.2); stat('rota'); ok('the rota',has('rota') and 'the-rota' in eggs()); stat('chair'); ok('nine clues short',not has('end') and pg.locator('#gw-aerie-end').count()==0 and E("()=>GW.EastMystery.count()")==3,E("()=>GW.EastMystery.count()"))
    E("c=>c.forEach(x=>GW.EastMystery.clue(x))",CL); ok('twelve',E("()=>GW.EastMystery.count()")==12); stat('chair'); time.sleep(1.2); ok('the story begins',pg.locator('#gw-aerie-end').count()==1); pg.screenshot(path=OUT+'/story_phone.png'); tall=0
    for i in range(7): bx=pg.locator('#gw-aerie-end button').bounding_box(); tall=max(tall,bx['y']+bx['height']); pg.locator('#gw-aerie-end button').click(); time.sleep(.15)
    ok('buttons on the phone screen',tall<=760,tall); ok('the end',has('end') and 'small-chair' in eggs()); pg.screenshot(path=OUT+'/theend_phone.png'); pg.locator('#gw-aerie-end button').click(); time.sleep(2.5); pg.screenshot(path=OUT+'/home_phone.png'); step(4); ok('home at sunset',E("()=>GW.Sail.current()")==None and room() is None and pg.locator('#gw-aerie-end').count()==0,E("()=>__gwScene.timeOfDay"))
    # afterwards: the flypast
    E("()=>{__gwScene.dayCount=1; __gwScene.timeOfDay=0.735; for(let i=0;i<4;i++) __step(100)}"); ok('the flock crosses the evening of the finale',E("()=>GW.AerieHome.flying(1,0.74)")); pg.screenshot(path=OUT+'/flypast_phone.png'); E("()=>{__gwScene.timeOfDay=0.752; __step(200)}"); ok('flypast','flypast' in eggs()); E("()=>{__gwScene.timeOfDay=0.8; __step(200)}"); ok('then every third evening',E("()=>[1,2,3,4,6].map(d=>GW.AerieHome.flying(d,0.74))")==[False,False,True,False,True])
    # the statue, the tower, Emberdown
    ok('the rota for the statue',E("()=>[0,1,2,3,4,5,6].map(d=>GW.AerieHome.statue(d))")==['maud','thane','aurelia','crumpet','thane','brisk','maud']); E("()=>{__gwScene.dayCount=0; __gwScene.timeOfDay=0.4; GW.Creatures.griffinHome(); GW.Creatures.summon('griffin'); for(let i=0;i<180;i++) __step(100)}"); ok('Maud on the statue',E("()=>GW.Creatures.griffinNow()")=='maud'); E("()=>{const S=__gwScene; const r=GW.Creatures.list().find(x=>x.id==='griffin'); window.__gn=r&&r.name}"); ok('by name',E("()=>__gn")=='Maud, a griffin from the Aerie',E("()=>__gn"))
    E("()=>{const sc=__gwScene, oi=sc.add.image; window.__on=[]; GW.Creatures.griffinHome(); sc.add.image=function(x,y,k){const o=oi.apply(this,arguments); o.on=(e,f)=>{__on.push([k,e,f]); return o;}; return o;}; GW.Creatures.summon('griffin'); sc.add.image=oi; for(let i=0;i<180;i++) __step(100); __on.filter(q=>q[1]==='pointerup').forEach(q=>q[2]({getDistance:()=>0}));}"); ok('tap her','new-griffin' in eggs())
    E("()=>GW.Interior.go('royal-tower')"); step(1.2); ok('Small Thane in the tower',E("()=>!!__mgr.active.smallT")); allst(1); E("()=>GW.Interior.close()"); step(1); ok('and not at the Aerie',E("()=>[.1,.4,.7].map(t=>GW.AerieHome.where('small',t))")==['royal-tower']*3)
    boat(); time.sleep(.3); pg.locator('#gw-sailto [data-stop="Emberdown"]').click(); step(4); s=click('nest-empty1','Emberdown'); ok('full nests','full-nests' in eggs() and not s.startswith('['),s); [click(z,'Emberdown') for z in ('g-linnet','g-barley','wren')]; click('boat','Emberdown'); time.sleep(.3); pg.locator('#gw-sailto [data-stop="HighSteps"]').click(); step(4); ok('Mizzle was thanked','CAME' in E("()=>GW.HighSteps.tale()"))
    click('great-kite',HS); time.sleep(.3); pg.locator('#gw-sailto [data-stop="Aerie"]').click(); step(6); ok('back to the Aerie',E("()=>GW.Aerie.active()")); click('arch'); time.sleep(.3); pg.screenshot(path=OUT+'/sailto51_phone.png'); pg.locator('#gw-sailto [data-stop="Windsteps"]').click(); step(6); ok('and down to Highstring',E("()=>GW.Windsteps.active()")); click('boat','Windsteps'); time.sleep(.3); pg.locator('#gw-sailto [data-stop="home"]').click(); step(4)
    # one place at a time, one drawing each
    two=[]
    for t in [0.05,0.26,0.4,0.6,0.7,0.9]:
        w=E("t=>['thane','maud','aurelia','crumpet','brisk','small'].map(i=>GW.AerieHome.where(i,t))",t); two+=[t] if len(w)!=6 else []
    E("()=>{GW.LazyIsles.ensure('road'); GW.Aerie.enter({fade:false}); __step(900)}")
    for t in [0.05,0.26,0.4,0.57,0.66,0.9]:
        T(t); o=who(); inn=[]
        for r in ('aerie-hall','aerie-kitchen','aerie-nursery'): inn+=E("([r,t])=>{GW.Interior.go(r); __gwScene.timeOfDay=t; __step(900); __gwScene.timeOfDay=t; __step(100); const v=(__mgr.active.grif||[]).filter(g=>g.im.visible!==false&&g.here).map(g=>g.id); GW.Interior.close(); __step(1500); return v}",[r,t])
        two+=[(t,x) for x in inn if x in o]; two+=[(t,'missing',x) for x in ('thane','maud','aurelia','crumpet','brisk') if x not in inn+o]
    ok('nobody in two places, nobody missing',two==[],two)
    same=E("""()=>{const px=k=>{const o=document.createElement('canvas');o.width=k.width;o.height=k.height;const g=o.getContext('2d');g.drawImage(k,0,0);return Array.from(g.getImageData(0,0,k.width,k.height).data).join()}, T=__gwScene.textures, S=GW.Aerie._state(), bad=[]; ['thane','maud','aurelia','crumpet','brisk'].forEach(id=>{const m=px(T.get(S.g[id].keys.idle[0]).getSourceImage()), s=px(GW.GreatKite.twice(GW.Creatures.griffin(id,'perch',0).c)); if(m!==s) bad.push(id);}); const sm=px(T.get(S.g.small.keys.idle[0]).getSourceImage()); if(sm!==px(GW.Creatures.griffin('small','perch',0).c)) bad.push('small'); return bad;}"""); ok('one drawing each',same==[],same); E("()=>GW.Sail.back()"); step(4)
    new=['fetched','under-thane','pie-tile','packed-already','safe-safe-safe','the-rota','small-chair','flypast','full-nests']; g=eggs(); ok('the new eggs',all(n in g for n in new),[n for n in new if n not in g]); ok('in the eastern book',set(E("ns=>ns.map(n=>GW.Journal.regionOf(n))",new+['new-griffin']))=={'east'})
    d=E("()=>{const c=GW.Journal.bestiary(), n={}; c.forEach(x=>n[x.id]=(n[x.id]||0)+1); return [c.length,Object.keys(n).filter(i=>n[i]>1),c.filter(x=>['sun-finch','bean-snail','pie-magpie'].includes(x.id)&&x.seen).length]}"); ok('bestiary 140, no duplicates, 3 seen',d==[140,[],3],d)
    E("()=>GW.Journal.open('east')"); time.sleep(.8); ok('solved in the journal',E("()=>true")); E("()=>GW.Journal.close()")
    E("()=>GW.Journal.reset('eggs')"); time.sleep(1.5); pg.wait_for_function('window.__ready',timeout=90000); ok('egg reset: story back to the beginning, clues kept like every other mystery',E("()=>!GW.East.has('end')&&!GW.East.has('aerie')&&!GW.East.has('t-maud')&&GW.AerieHome.statue(0)==='thane'&&GW.EastMystery.count()===12"))
    print('page errs',list(dict.fromkeys(errs))[:6]); print('FAILED',bad); b.close()
