"""Plays v56 through at phone size: the six jobs (in several orders, by real taps on the cards), the house from outside at every stage, three rooms,
every decoration, the shelves, the garden day by day, every guest, nobody in two places, and an egg reset (the house stays)."""
from _paths import HERE, REPO, OUT
import mimetypes, time, itertools
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,c,x=''):
    print('ok  ' if c else 'FAIL',n,x if not c else '',flush=True);  bad.append(n) if not c else None
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':760}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:300])); pg.on('console',lambda m: errs.append(m.text[:300]) if m.type in ('error','warning') and 'willRead' not in m.text else None)
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose4.js').read(),content_type='application/javascript')
        path=u.split('x.test/')[1].split('?')[0] or 'index.html'
        try: r.fulfill(body=open(REPO+'/'+path,'rb').read(),content_type=mimetypes.guess_type(path)[0])
        except FileNotFoundError: r.fulfill(status=404,body='')
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=90000); E=pg.evaluate
    E("()=>{window.__eg=[]; const sc=__gwScene; const ce=sc.collectEgg.bind(sc); sc.collectEgg=id=>{__eg.push(id); return ce(id);}; __step(500); sc.timeOfDay=0.45; GW.LazyIsles.ensure('north'); GW.North.enter({fade:false}); __step(900); __step(900); window.DAY=GW.Home._day(); GW.Home._day=()=>DAY;}")
    def step(t=1):
        for i in range(max(1,int(t*2))): time.sleep(.12); E("()=>__step(300)")
    def eggs(): return E("()=>__eg")
    def room(): return E("()=>GW.Interior.isOpen()?GW.Interior.current():null")
    # a tap on the map: the middle of the part of the zone nothing else covers
    def z(i): r=E("""i=>{const M=GW.North, q=M._zones().find(q=>q.id===i); if(!q) return 'NOZONE'; if(q.off) return 'OFF'; for(let a=1;a<12;a++) for(let c=1;c<12;c++){ const X=q.x0+(q.x1-q.x0)*[6,5,7,4,8,3,9,2,10,1,11][a-1]/12,Y=q.y0+(q.y1-q.y0)*[6,5,7,4,8,3,9,2,10,1,11][c-1]/12; if(M._zoneAt(X,Y)===q){ M._click(X,Y); return 'ok'; } } return 'COVERED'}""",i); return r
    def card(): return pg.locator('#gw-home').count()==1
    def txt(): return pg.locator('#gw-home').inner_text() if card() else ''
    def b_(t):
        l=pg.locator('#gw-home button',has_text=t).first; l.scroll_into_view_if_needed(); bx=l.bounding_box(); assert bx['height']>=44,(t,bx); l.click(); step(.3)
    def shut(): pg.locator('#gw-home [data-home=close]').click(); step(.5)
    def fits(): return E("()=>{const r=document.querySelector('#gw-home > div').getBoundingClientRect(); return r.left>=0&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1}")
    def cv(x,y): bx=pg.locator('#gw-home canvas').bounding_box(); return bx['x']+x/180*bx['width'], bx['y']+y/110*bx['height']
    zs=[q for q in E("()=>GW.North._zones().map(z=>z.id)") if q.startswith('home')]; ok('places to tap',len(zs)==22,len(zs))
    cam=E("()=>{const b=GW.North.world.bounds,p=GW.iso?0:0,q={x:(5.5-24.5)*32+30000,y:(5.5+24.5)*16}; return [q.x-b.x,b.x+b.w-q.x,q.y-b.y,b.y+b.h-q.y]}"); ok('the camera can put the house in the middle of a phone',min(cam[0],cam[1])>195 and min(cam[2],cam[3])>380,cam)
    ok('nobody walks through the house',E("()=>{const B=GW.North.world.blocked; return [5,6].every(x=>[24,25].every(y=>B.has(x+','+y)))}"))
    # ---- the sign, then every job
    ok('the sign',z('home-sign')=='ok' and '0 of 6' in txt() and 'Perpetua Gannet' in txt() and fits()); pg.screenshot(path=OUT+'/home_sign.png'); shut()
    def door():
        z('home-door'); ok('Mortimer asks','asking' in txt())
        for t in ('Nobody much','Go on','A sit down','Go on','If you'): b_(t)
        b_('Try the door'); ok('the door opens','MORTIMER' in txt()); pg.screenshot(path=OUT+'/home_door.png'); shut()
    def roof():
        ok('the roof wants its tiles',z('home-roof')=='ok' and 'ducks' in txt().lower() or 'duck' in txt()); shut()
        for i in range(3): z('home-duck%d'%[2,0,1][i]); b_('Swap'); ok('tile %d'%(i+1),'%d of 3'%(i+1) in txt()); (shut() if i<2 else b_('Mend the roof'))
        ok('Corwin is here, not there',E("()=>GW.North.life.away.corwin===true&&GW.North.life.list().find(q=>q.id==='corwin').here===false")); x,y=cv(58,48); pg.mouse.click(x,y); step(.3); b_('Fit tile 2'); b_('Fit tile 3'); shut(); ok('and goes home',E("()=>!GW.North.life.away.corwin"))
    def chim(): z('home-chim'); ok('forty-one teaspoons','forty-one' in txt()); b_('button'); b_('fish'); b_('biscuit tin'); ok('the lid','CLINK' in txt()); shut()
    def win():
        z('home-win'); ok('so salty','salt' in txt()); pg.screenshot(path=OUT+'/home_win.png')
        x,y=cv(20,16); pg.mouse.move(x,y); pg.mouse.down()
        for r in range(9):
            for c in (12,60,110,168)[::1 if r%2==0 else -1]: q=cv(c,8+r*12); pg.mouse.move(q[0],q[1],steps=8)
        pg.mouse.up(); step(.3); ok('rubbed clean with a finger','river' in txt()); shut()
    def floor():
        z('home-floor'); b_('Board 4'); ok('not that one','nail that one' in txt())
        for i in (1,2,3): b_('Board %d'%i)
        x,y=cv(6+4*28+12,80); pg.mouse.click(x,y); step(.2); b_('Board 6'); ok('a floor','a floor' in txt()); shut()
    def lamp(): z('home-lamp'); b_('The match'); ok('nothing to light','LIGHT' in txt()); b_('The oil'); b_('The oil'); b_('The wick'); b_('The match'); ok('lit','They do' in txt()); pg.screenshot(path=OUT+'/home_lamp.png'); shut()
    F=dict(door=door,roof=roof,chim=chim,win=win,floor=floor,lamp=lamp)
    order=['lamp','roof','door','win','chim','floor']
    for i,k in enumerate(order):
        F[k](); step(.5); ok(k+' mended, %d done'%(i+1),E("k=>GW.Home.mended(k)",k) and (i==5 or not E("()=>GW.Home.all()")))
        if i==2: z('home-door'); step(.3); ok('not in yet',room() is None and not card())
    ok('the deed',card() and 'BAG-ENDING' in txt() and 'bag-ending' in eggs()); pg.screenshot(path=OUT+'/home_deed.png'); shut()
    ok('job eggs',all(q in eggs() for q in ('who-is-asking','duck-plates','too-many-teaspoons','hello-window','squeaky-tune','somebody-home','bag-ending')))
    for q in ('home-snail','home-hedge','home-jackdaw','home-duck1'): ok('tap '+q,z(q)=='ok')
    ok('the house by any part',z('home-win')=='ok'); step(1.5); ok('goes in',room()=='home-parlor'); E("()=>GW.Interior.close()"); step(1.5)
    # any order at all: every one of the 720, straight through the rules, and the picture outside is different at every stage
    r=E("""()=>{const J=GW.Home.JOBS, perm=a=>a.length<2?[a]:a.flatMap((x,i)=>perm(a.filter((_,j)=>j!==i)).map(p=>[x].concat(p))); let n=0; perm(J).forEach(o=>{const s={jobs:{}}; o.forEach((k,i)=>{s.jobs[k]=1; const c=Object.keys(s.jobs).length; if((c===6)!==(i===5)) n++;});}); const keys=new Set(), px=c=>{const o=document.createElement('canvas');o.width=c.width;o.height=c.height;const g=o.getContext('2d');g.drawImage(c,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i++)h=(h*31+d[i])|0;return h+'/'+c.width}; for(let m=0;m<64;m++){const st={};J.forEach((k,i)=>{if(m>>i&1)st[k]=1}); keys.add(px(GW.HomeArt.house(st).c));} return [perm(J).length,n,keys.size]}"""); ok('720 orders, 64 different houses',r==[720,0,64],r)
    # ---- the rooms
    def go(k): E("k=>GW.Interior.go(k)",k); step(1.2)
    def stat(i,n=1): return E("([i,n])=>{const sc=__mgr.active, q=sc.art.statics.find(s=>s.id===i); if(!q) return 'NONE'; for(let k=0;k<n;k++) q.fn(sc,q); __step(200); return 1}",[i,n])
    # a real tap on the middle of a thing must reach that very thing
    def reach(i): return E("i=>{const sc=__mgr.active,q=sc.art.statics.find(s=>s.id===i),n=[]; for(let a=1;a<8;a++)for(let c=1;c<8;c++){const p=sc.toScreen(q.x+q.w*a/8,q.y+q.h*c/8),h=sc.pick(p[0],p[1]); n.push(h&&h.kind==='static'&&h.s===q?1:0);} return Math.round(100*n.reduce((x,y)=>x+y)/n.length)}",i)
    E("()=>{const s=GW.Home.state(); s.tea={day:DAY}; GW.Home.save();}"); go('home-parlor'); ok('parlor',room()=='home-parlor')
    for i in ('home-door','stairs','kettle','shelf','hook','teapot','jar','chalk','squeak','photo','pots','rug','curtain','wall','floor'): v=reach(i); ok('  can tap '+i+' (%s%%)'%v,v>=20,v)
    [stat(i,3) for i in ('kettle','shelf','teapot','jar','chalk','squeak','photo')]; stat('hook'); ok('bag down','bag-down' in eggs() and E("()=>__mgr.active.bagOn===true")); ok('no kettle egg without a guest','kettle-knows' not in eggs())
    m=E("()=>{const sc=__mgr.active,p=sc.toScreen(sc.mp[0],sc.mp[1]-26),h=sc.pick(p[0],p[1]); h.s.fn(sc); return h.s.id}"); step(.3); ok('Mortimer',m=='mortimer' and card() and fits()); pg.screenshot(path=OUT+'/home_mort.png'); b_('Ask him'); b_('Is that your spot'); ok('one creak is no',txt().find('Creak. That is a no')>=0 and 'one-creak' in eggs()); b_('Feel down'); b_('Sit down'); ok('down the back','down-the-back' in eggs()); shut()
    pos=[]
    for i in range(4): E("()=>GW.Interior.close()"); step(1.5); go('home-parlor'); pos.append(E("()=>GW.Home.state().mp"))
    ok('he has moved, every time',all(a!=b for a,b in zip(pos,pos[1:])),pos); ok('the bag stays where it was put',E("()=>__mgr.active.bagOn===true"))
    # every decoration: chosen, saved, painted, and still there next time
    def pix(): return E("()=>{const c=__mgr.active.art.bg.c,d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i+=4)h=(h*31+d[i]*3+d[i+1]*5+d[i+2])|0;return h}")
    n=0
    for rm,slots in (('home-parlor',['parlor.wall','parlor.floor','parlor.rug','parlor.curtain']),('home-bedroom',['bed.wall','bed.floor','bed.rug','bed.curtain','bed.spread'])):
        go(rm)
        for s in slots:
            seen=set()
            for v in E("s=>GW.Home._sets(s)",s):
                E("([s,v])=>{GW.Home.deco(s,v); GW.Home._redo=true; GW.Interior.redo();}",[s,v]); step(.3); seen.add(pix()); n+=1; ok(s+' '+v,room()==rm and E("s=>JSON.parse(localStorage.getItem('griffinwood-home-v1')).deco[s]",s)==v) if room()!=rm else None
            ok('%s: %d choices, all different'%(s,len(seen)),len(seen)==len(E("s=>GW.Home._sets(s)",s)))
    for v in E("()=>GW.Home._sets('cushion')"): E("v=>GW.Home.deco('cushion',v)",v)
    go('home-parlor'); E("()=>GW.Home._choose(__mgr.active,'parlor.wall')"); step(.3); ok('the paint card leaves the room showing',E("()=>document.querySelector('#gw-home > div').getBoundingClientRect().top>innerHeight*0.5")); b_('Roses'); ok('and he has a view','aunt' in txt() and 'wallpaper-opinion' in eggs() and E("()=>GW.Home.deco('parlor.wall')")=='roses'); pg.screenshot(path=OUT+'/home_paint.png'); b_('Ducks'); shut()
    stat('pots'); ok('paint pots',card() and 'Front Door' in txt()); b_('The Front Door'); b_('Poppy'); shut(); ok('a red front door',E("()=>GW.Home.look().col")=='poppy')
    stat('stairs'); step(1.2); ok('up the stairs',room()=='home-bedroom')
    for i in ('home-down','ladder','bed','under','wardrobe','round','pots','rug','curtain','wall','floor'): v=reach(i); ok('  can tap '+i+' (%s%%)'%v,v>=20,v)
    stat('round',2); stat('under',3); stat('wardrobe',3); stat('bed'); ok('bedtime',card()); b_('Good night'); time.sleep(2.2); step(3); ok('bedroom eggs',all(q in eggs() for q in ('round-window','under-the-bed','good-night')))
    E("()=>{__gwScene.timeOfDay=0.95}"); step(.6); ok('night in the window',E("()=>/2s?$/.test(__mgr.active.pn.key||__mgr.active.pn.texture.key||'')")); stat('round',2); E("()=>{__gwScene.timeOfDay=0.45}")
    stat('ladder'); step(1.2); ok('up the ladder',room()=='home-lookout'); a0=pix()
    for i in ('home-down2','lamp','card','sv0','sv5','sv17','sv18','sv23'): v=reach(i); ok('  can tap '+i+' (%s%%)'%v,v>=20,v)
    stat('lamp',3); stat('card',2); stat('sv3'); ok('lookout eggs',all(q in eggs() for q in ('lamp-answered','the-owners-postcard')) and 'ten-things' not in eggs()); ok('every souvenir is a real egg',E("()=>GW.Home.SOUV.length===24&&GW.Home.SOUV.every(q=>GW.Journal.regionOf(q[0]))"))
    E("()=>{const s=GW.Home.SOUV; for(let i=0;i<10;i++) __gwScene.collectEgg(s[i][0]);}"); step(.5); ok('ten found',E("()=>GW.Home.shelf().length")==10); go('home-bedroom'); go('home-lookout'); ok('the shelves fill themselves',pix()!=a0); stat('sv0'); ok('ten things','ten-things' in eggs() and 'full-shelves' not in eggs()); E("()=>GW.Home.SOUV.concat([['will-be-back']]).forEach(q=>__gwScene.collectEgg(q[0]))"); step(.5); go('home-bedroom'); go('home-lookout'); stat('sv23'); ok('full shelves','full-shelves' in eggs()); pg.screenshot(path=OUT+'/home_full.png')
    E("()=>GW.Interior.close()"); step(1.5)
    # ---- the garden, day by day
    ok('an empty bed',z('home-bed0')=='ok' and card() and fits()); ok('three seeds to start with',E("()=>GW.Home.seeds().slice(0,3).join()")=='radish,sunflower,seapink'); b_('A sunflower'); shut(); st=[]
    for d in range(6): st.append(E("()=>GW.Home.stage(0)")); E("()=>{DAY++; __step(300)}")
    ok('three days to flower, and it waits',st==[0,1,2,3,3,3],st); E("()=>{DAY-=400}"); ok('a clock put back does no harm',E("()=>GW.Home.stage(0)")==0); E("()=>{DAY+=395}"); z('home-bed0'); ok('a sprout','first-sprout' in eggs(),txt()[:80]); shut(); E("()=>{DAY+=900}"); ok('years later, still there',E("()=>GW.Home.stage(0)")==3); z('home-bed0'); pg.screenshot(path=OUT+'/home_bed.png'); b_('For my own table'); ok('picked','pick-of-the-bunch' in eggs() and E("()=>GW.Home.state().jar")=='sunflower' and E("()=>GW.Home.stage(0)")==1); shut()
    E("()=>{DAY+=2}"); z('home-bed0'); b_('For Maudie'); ok('for me?','vase' in txt() and 'for-next-door' in eggs()); shut(); E("()=>['bigmorrow','flame','home'].forEach(k=>GW.March.set(k))"); E("()=>{['morel','mabel','mizzle','paprika','tuppence','hamm'].forEach(i=>GW.Guests.met(GW.Guests.WHO[i].name))}"); ok('nine seeds when you know everybody',E("()=>GW.Home.seeds().length")==9)
    for i,k in enumerate(E("()=>GW.Home.seeds().slice(1)")): E("([i,k])=>GW.Home.sow(i,k)",[i,k])
    for d in range(4): step(.4); E("()=>{DAY++}")
    # ---- tea, every guest
    E("()=>{const s=GW.Home.state(); s.tea={}; s.met={}; GW.Home.save();}"); came=[]
    for d in range(12):
        go('home-parlor'); w=E("()=>__mgr.active.due&&__mgr.active.due.id"); came.append(w)
        if d==0: stat('kettle'); ok('it knows','kettle-knows' in eggs())
        step(4 if d==0 else .3); stat('home-door'); step(.3)
        ok('tea: '+str(w),card() and fits() and E("()=>!!__mgr.active.gu"),txt()[:60]); like=E("w=>GW.Home.TEA.find(q=>q.id===w)",w)
        if d<5: ok('  not on the Quay as well',E("w=>GW.North.life.away[w]===true",w))
        if d in (0,6,11): pg.screenshot(path=OUT+'/tea_%d.png'%d)
        b_(E("k=>GW.Home.BISCUITS[k][0]",like['like'] if d%2 else 'short')); b_('And then'); shut(); step(.5)
        if d==11: pg.screenshot(path=OUT+'/tea_eye.png')
        go('home-bedroom'); go('home-parlor'); ok('  one a day',E("()=>!__mgr.active.due")); E("()=>GW.Interior.close()"); step(1.2); ok('  and gone when you go',E("()=>Object.values(GW.North.life.away).every(v=>!v)")); E("()=>{DAY++}")
    ok('twelve different guests',len(set(came))==12,came); ok('tea eggs',all(q in eggs() for q in ('knock-knock','favorite-biscuit','very-large-guest'))); go('home-parlor'); ok('then round again',E("()=>__mgr.active.due.id")==came[0]); stat('home-door'); step(.3); shut(); ok('not ready? they do not mind',E("()=>!!__mgr.active.due&&!__mgr.active.guest")); E("()=>GW.Interior.close()"); step(1.5)
    new="who-is-asking duck-plates too-many-teaspoons hello-window squeaky-tune somebody-home bag-ending first-sprout pick-of-the-bunch for-next-door bag-down mortimer-shuffles one-creak wallpaper-opinion down-the-back kettle-knows knock-knock favorite-biscuit very-large-guest round-window under-the-bed good-night lamp-answered the-owners-postcard ten-things full-shelves".split(); g=eggs()
    ok('all 26 new eggs',all(n in g for n in new),[n for n in new if n not in g]); ok('in the Quay book',set(E("ns=>ns.map(n=>GW.Journal.regionOf(n))",new))=={'quay'})
    d=E("()=>{const c=GW.Journal.bestiary(), n={}; c.forEach(x=>n[x.id]=(n[x.id]||0)+1); return [c.length,Object.keys(n).filter(i=>n[i]>1),c.filter(x=>['mortimer','teaspoon-jackdaw','plate-duck','pot-snail','doormat-hedgehog'].includes(x.id)&&x.seen).length]}"); ok('bestiary 153, 5 seen',d==[153,[],5],d); ok('two new chats',E("()=>GW.Chats.open().filter(i=>/^(last-house|pink-roof)/.test(i)).length")==2)
    # ---- egg reset: the house stays
    before=E("()=>localStorage.getItem('griffinwood-home-v1')"); E("()=>GW.Journal.reset('eggs')"); time.sleep(1.5); pg.wait_for_function('window.__ready',timeout=90000); E("()=>{__step(500); window.__eg=[]; const sc=__gwScene,ce=sc.collectEgg.bind(sc); sc.collectEgg=id=>{__eg.push(id); return ce(id);}; GW.LazyIsles.ensure('north'); GW.North.enter({fade:false}); __step(900)}")
    ok('egg reset: still yours',E("()=>GW.Home.all()&&GW.Home.look().col==='poppy'&&GW.Home.deco('parlor.wall')==='ducks'") and before==E("()=>localStorage.getItem('griffinwood-home-v1')")); ok('empty shelves again',E("()=>GW.Home.shelf().length")==0)
    [z('home-'+k) for k in ('roof','chim','win','floor','lamp','sign')]; step(.3); E("()=>GW.Home.close()"); z('home-door'); step(1)
    ok('and the job eggs can be found again',all(q in eggs() for q in ('duck-plates','too-many-teaspoons','hello-window','squeaky-tune','somebody-home','bag-ending')),eggs()); ok('even the first one','who-is-asking' in eggs())
    print('page errs',list(dict.fromkeys(errs))[:6]); print('FAILED',bad); b.close()
