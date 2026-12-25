"""Plays v48 through at phone size: feather, naming the boat, the crossing, the five treasures, three rooms, three clues, home, egg reset."""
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
    E("()=>{window.__eg=[]; const sc=__gwScene; const ce=sc.collectEgg.bind(sc); sc.collectEgg=id=>{__eg.push(id); return ce(id);}; __step(500); sc.timeOfDay=0.4;}"); errs.clear()
    def step(t=2.6):
        for i in range(int(t*2)): time.sleep(0.5); E("()=>__step(300)")
    def room(): return E("()=>GW.Interior.isOpen()?GW.Interior.current():null")
    def click(z): return E("z=>{const M=GW.Emberdown,q=M._zones().find(q=>q.id===z); if(!q) return 'NOZONE'; if(q.off) return 'OFF'; const hit=M._click((q.x0+q.x1)/2,(q.y0+q.y1)/2); return (hit===z?'':'['+hit+'] ')+(M._state().lastSaid||'')}",z)
    def tap(what): E("w=>{const p=w==='feather'?GW.Sail.FEATHER:GW.Sail.BOAT, x=(p[0]-p[1])*32, y=(p[0]+p[1])*16-(w==='feather'?22:40); const P={x:x,y:y,isDown:false,worldX:x,worldY:y}; __inH.filter(q=>q[0]==='pointerdown').forEach(q=>q[1](P,[])); __inH.filter(q=>q[0]==='pointerup').forEach(q=>q[1](P,[]));}",what)
    def statics(n=3): E("n=>{__step(1500); const sc=__mgr.active; sc.art.statics.filter(s=>s.fn&&!s.stop).forEach(s=>{for(let i=0;i<n;i++) s.fn(sc,s);}); __step(500);}",n)
    def leave(i): E("i=>{const sc=__mgr.active, q=sc.art.statics.find(s=>s.id===i); q.fn(sc,q)}",i); step(1.6)
    tap('boat'); step(.5); ok('no feather, no sailing',pg.locator('#gw-boatname').count()==0 and not E("()=>GW.Emberdown.active()"))
    tap('feather'); step(.5); ok('feather picked up',E("()=>GW.East.has('feather')")); tap('boat'); time.sleep(.3)
    ok('eight names',pg.locator('#gw-boatname [data-boat]').count()==8); bx=pg.locator('#gw-boatname [data-boat="7"]').bounding_box(); ok('last name reachable on a phone',bx and bx['y']+bx['height']<=760,bx); pg.screenshot(path=OUT+'/boatname_phone.png')
    pg.locator('#gw-boatname [data-boat="7"]').click(); time.sleep(1.6); pg.screenshot(path=OUT+'/crossing_phone.png'); step(3); ok('on Emberdown',E("()=>GW.Emberdown.active()")); ok('named',E("()=>GW.Sail.name()")=='Probably Fine')
    ok('door waits','waiting' in click('door-hoard')); ok('hoard shut',room() is None)
    click('item-marble'); ok('wrong nest rolls it back','rolls back' in click('nest-blue')); click('nest-round'); ok('one spot lit','One of the five' in click('door-hoard'),click('door-hoard'))
    for i,n in [('mirror','shiny'),('boot','blue'),('bell','bells'),('cosy','soft')]: a=click('item-'+i); c=click('nest-'+n); ok(i+' goes home',not a.startswith('[') and not c.startswith('[') and E("i=>GW.East.has('home-'+i)",i),[a,c])
    ok('door open',E("()=>GW.Emberdown.open()"))
    click('nest-shiny'); [click('nest-spoons') for _ in range(3)]; click('nest-empty1'); [click(z) for z in ('crab','wren','newt','hills','crag','hollow2')]
    ok('no zone hidden under another',all(not click(z).startswith('[') for z in ('nest-empty2','nest-bells','hills','crag','stern','nest-soft')),[ (z,click(z)[:30]) for z in ('nest-empty2','nest-bells','hills','crag','stern','nest-soft')]); E("()=>GW.Sail.close()")
    for z,r,d in [('door-hoard','ember-hoard','hoard-door'),('door-hollow','ember-hollow','hollow-door'),('climb','ember-high','high-door')]: click(z); step(1); ok(r,room()==r,room()); statics(); leave(d); ok('back out',room() is None and E("()=>GW.Emberdown.active()"))
    ok('three clues',E("()=>GW.EastMystery.count()")==3)
    go=lambda w:(time.sleep(.3),pg.locator('#gw-sailto [data-stop="'+w+'"]').click(),step(4)); click('boat'); go('home'); ok('home',not E("()=>GW.Emberdown.active()")); tap('boat'); go('Emberdown'); ok('second trip, by the travel card (v49)',E("()=>GW.Emberdown.active()")); click('boat'); go('home')
    new=['gold-feather','boat-named','spare-crown','teaspoon-nest','round-door','dragon-pillow','shell-teacups','highest-nest']; g=E("()=>__eg"); ok('all 8 new eggs',all(n in g for n in new),[n for n in new if n not in g]); ok('in the new book',set(E("ns=>ns.map(n=>GW.Journal.regionOf(n))",new))=={'east'})
    d=E("()=>{const c=GW.Journal.bestiary(), n={}; c.forEach(x=>n[x.id]=(n[x.id]||0)+1); return [c.length,Object.keys(n).filter(i=>n[i]>1),c.filter(x=>['button-crab','nest-wren','ember-newt'].includes(x.id)&&x.seen).length]}"); ok('bestiary, no duplicates, 3 seen',d[1:]==[[],3],d)
    E("()=>GW.Journal.open('east')"); time.sleep(.8); pg.screenshot(path=OUT+'/journal_phone.png'); s=E("()=>{const a=document.getElementById('gwj-shelf').getBoundingClientRect(); return [a.right,innerWidth,document.querySelectorAll('.gwj-spine').length]}"); ok('ten books fit',s[0]<=s[1] and s[2]==10,s); E("()=>GW.Journal.close()")
    E("()=>{GW.StarHome.finish(); GW.Journal.reset('eggs')}"); time.sleep(1.5); pg.wait_for_function('window.__ready',timeout=90000); ok('egg reset: feather is back, star falls again, boat keeps her name',E("()=>!GW.East.has('feather')&&!GW.StarHome.done()&&GW.Sail.name()==='Probably Fine'"))
    print('page errs',list(dict.fromkeys(errs))[:6]); print('FAILED',bad); b.close()
