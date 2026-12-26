"""Plays v55 through at phone size: the lift, the teacup, four things they kept, the Tall Garden, four rooms, the homecoming, nobody in two
places on any day, every visitor to Griffinwood, the bag, the book, egg reset."""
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
    def click(z): return E("z=>{const M=['Embermarch','Lanternfall','HighPools','LongTable','TallGarden'].map(k=>GW[k]).find(m=>m.active()),q=M._zones().find(q=>q.id===z); if(!q) return 'NOZONE'; if(q.off) return 'OFF'; const hit=M._click((q.x0+q.x1)/2,(q.y0+q.y1)/2); return (hit===z?'':'['+hit+'] ')+(M._state().lastSaid||'')}",z)
    def eggs(): return E("()=>__eg")
    def M(k): return E("k=>GW.March.has(k)",k)
    def stat(i,n=1): return E("([i,n])=>{const sc=__mgr.active, q=sc.art.statics.find(s=>s.id===i); for(let k=0;k<n;k++) q.fn(sc,q); __step(300); return 1}",[i,n])
    def allst(k=1): E("k=>{const sc=__mgr.active; for(let i=0;i<k;i++) sc.art.statics.filter(s=>s.fn&&!s.stop).forEach(s=>s.fn(sc,s)); __step(300)}",k)
    def out(): E("()=>{const sc=__mgr.active, q=sc.art.statics.find(s=>s.stop); q.fn(sc,q)}"); step(1.6)
    def film(n,secs=.9):
        for i in range(n): time.sleep(secs); E("()=>GW.Cutscene._next()")
        time.sleep(.8)
    def roof(): return E("()=>__objs.filter(o=>!o.dead&&o.visible!==false&&/dragon/i.test(o.key||'')).map(o=>o.key).slice(0,4)")
    def v(n): return E("n=>GW.SmudgeDay._s()[n].visible!==false",n)
    def tap(n): E("n=>GW.SmudgeDay._s()[n]._tap()",n); step(.3); return E("()=>document.getElementById('info')?document.getElementById('info').textContent:''")
    def act(k): return E("k=>GW[k].active()",k)
    def sc(js): return E("()=>{const s=['Embermarch','Lanternfall','HighPools','LongTable','TallGarden'].map(k=>GW[k]).find(m=>m.active())._state(); return "+js+"}")
    def run(n): E("n=>{for(let i=0;i<n;i++)__step(100)}",n)
    def hop(z,to): s=click(z); time.sleep(3.2); step(1.5); ok('to '+to,act(to),s[:60])
    ALL="['awake','trowel','specs','scarf','packed','flown','cinder','pudding','tumble','friends','hollow','road','plug','rocks','sponge','springs','pepper']"
    E("()=>{GW.East.set('door'); "+ALL+".forEach(k=>GW.March.set(k)); GW.LazyIsles.ensure('road'); GW.Lanternfall.enter({fade:false});}"); step(1); T(0.45)
    click('t-rumble'); ok('no lift before the lanterns',pg.locator('#gw-ask').count()==0); E("()=>GW.March.set('flame')"); ok('nobody visits yet',E("()=>[0,1,2,3,4].every(d=>{__gwScene.dayCount=d; return GW.Visits.now(0.45)===null})")); E("()=>{__gwScene.dayCount=4}")
    click('t-rumble'); ok('a lift?',pg.locator('#gw-ask').count()==1); pg.locator('#gw-ask [data-ask=yes]').click(); time.sleep(1); ok('the ride',E("()=>GW.Cutscene.active()")); film(3,1.0); step(1.5); ok('in Bigmorrow',act('LongTable') and not act('Lanternfall') and M('bigmorrow') and 'a-lift-home' in eggs()); T(0.45)
    def cover(m): return [q for q in E("""m=>{const M=GW[m], Z=M._zones().filter(z=>!z.off); return Z.map(q=>{ let n=0,t=0; for(let i=1;i<6;i++) for(let j=1;j<6;j++){ const P=q.x0+(q.x1-q.x0)*i/6,R=q.y0+(q.y1-q.y0)*j/6; let b=null; Z.forEach(w=>{ if(P<w.x0||P>w.x1||R<w.y0||R>w.y1) return; if(!b||w.pri>b.pri||(w.pri===b.pri&&w.area<b.area)) b=w;}); t++; if(b===q) n++; } return [q.id,Math.round(100*n/t)] }).filter(q=>q[1]<45)}""",m)]
    print('   less than half free:',cover('LongTable'))
    def tapz(z): return E("""z=>{const M=['LongTable','TallGarden','Lanternfall'].map(k=>GW[k]).find(m=>m.active()),q=M._zones().find(q=>q.id===z); if(!q) return 'NOZONE'; if(q.off) return 'OFF'; for(let i=1;i<12;i++) for(let j=1;j<12;j++){ const P=q.x0+(q.x1-q.x0)*i/12,R=q.y0+(q.y1-q.y0)*j/12; let b=null; M._zones().forEach(w=>{ if(w.off||P<w.x0||P>w.x1||R<w.y0||R>w.y1) return; if(!b||w.pri>b.pri||(w.pri===b.pri&&w.area<b.area)) b=w;}); if(b===q){ M._click(P,R); return M._state().lastSaid||''; } } return 'COVERED'}""",z)
    # the teacup, and the first of four
    s=tapz('cup'); s=tapz('cup'); ok('somebody in the teacup','in-a-teacup' in eggs(),s[:60]); ok('not until all four',pg.locator('#gw-ask').count()==0); s=tapz('chair'); ok('her chair',M('k-chair') and 'plumped' in s); s=tapz('chair'); ok('once is enough',E("()=>GW.March.kept()")==1)
    for _ in range(3): tapz('salt'); run(60)
    ok('the salt','salt-please' in eggs()); tapz('butter'); tapz('milk'); ok('butter and milk','butter-slide' in eggs() and 'across-the-milk' in eggs()); [tapz(z) for z in ('sugar','fruit','books','rack','loaf','jam','spoon','candle0','mouse','ant','g-bramley','y-smudge','y-cinder','y-pudding','y-tumble','t-clove','t-sorrel','mountains')]
    tapz('door-book'); step(1.4); ok('inside a book',room()=='big-book'); allst(3); ok('her page',M('k-book') and 'bookworm' in eggs()); out(); tapz('door-letters'); step(1.4); ok('the letters',room()=='big-letters'); stat('read',2); time.sleep(4.6); allst(2); ok('dear Smudge',M('letter') and 'dear-smudge' in eggs()); out()
    # the garden
    s=tapz('garden'); time.sleep(3.2); step(1.5); ok('the Tall Garden',act('TallGarden')); T(0.45); print('   less than half free:',cover('TallGarden')); s=tapz('row'); ok('her row',M('k-row')); tapz('dew'); tapz('can'); run(60); [tapz('g-cairn') for _ in range(3)]; [tapz('g-bracken') for _ in range(2)]; ok('dew, rain and birds',all(k in eggs() for k in ('dew-upside-down','rain-on-request','birds-in-him')))
    [tapz(z) for z in ('bee','bug','wall','toybox','label')]; tapz('door-moss'); step(1.4); ok('her old room',room()=='big-mossroom'); allst(2); ok('the marks','marks-on-the-wall' in eggs()); out(); tapz('door-toybox'); step(1.4); ok('the toy box',room()=='big-toybox'); allst(2); ok('the last of four',M('k-toy') and M('kept') and 'gentle-top' in eggs() and 'the-other-woody' not in eggs()); out()
    tapz('up'); time.sleep(3.2); step(1.5); ok('back on the table',act('LongTable')); T(0.45)
    # home
    tapz('cup'); ok('tell her?',pg.locator('#gw-ask').count()==1); pg.locator('#gw-ask [data-ask=yes]').click(); time.sleep(1); ok('the homecoming',E("()=>GW.Cutscene.active()")); film(4,1.0); step(1.5); ok('she is home',M('home') and 'will-be-back' in eggs()); ok('in her chair, not the cup',sc("s.mb.visible!==false&&/cup0/.test(s.cup.key)")); s=tapz('chair'); ok('and she talks','Hello, dear' in s,s[:50]); [tapz('g-bramley') for _ in range(3)]
    two=[]
    for d in range(5):
        for t in (0.05,0.22,0.27,0.33,0.45,0.60,0.62,0.68,0.75,0.95):
            E("d=>{__gwScene.dayCount=d}",d); T(t); E("d=>{__gwScene.dayCount=d}",d); r=E("""()=>{const t=__gwScene.timeOfDay, v=GW.Visits.now(t), out=[]; ['bracken','cairn','butterbur','bramley'].forEach(id=>{const w=GW.LongTable.where(id,t); if((v===id)!==(w==='village')) out.push([id,w,v]);}); const S=GW.LongTable._state(), vis=S.big.filter(o=>o.im.visible!==false).map(o=>o.id).sort().join(), want=['bracken','bramley','cairn'].filter(id=>GW.LongTable.where(id,t)==='table').join(); if(vis!==want) out.push([vis,want]); return out}"""); two+=[(d,t,x) for x in r]
    ok('nobody in two places on any day',two==[],two[:4]); E("()=>{__gwScene.dayCount=1}"); T(0.45); s=tapz('salt'); ok('no arm while he is out','out today' in s,s[:50])
    same=E("""()=>{const px=k=>{const o=document.createElement('canvas');o.width=k.width;o.height=k.height;const g=o.getContext('2d');g.drawImage(k,0,0);return Array.from(g.getImageData(0,0,k.width,k.height).data).join()}, T=__gwScene.textures, bad=[], S=GW.LongTable._state(), C=GW.Creatures; ['smudge','cinder','pudding','tumble'].forEach(id=>{ if(px(T.get(S.young[id].keys.idle[0]).getSourceImage())!==px(C.dragonling(id,2).c)) bad.push(id); }); ['rumble','clove','sorrel'].forEach((id,i)=>{ if(px(T.get(S.teens[i].keys.idle[0]).getSourceImage())!==px(GW.LanternArt.teen(id,'lean').c)) bad.push(id); }); return bad}"""); ok('small dragons and teenagers are the same as ever',same==[],same)
    # rumble, wick, and home
    E("()=>{__gwScene.dayCount=4}"); tapz('t-rumble'); pg.locator('#gw-ask [data-ask=yes]').click(); time.sleep(3.2); step(1.5); ok('down to Lanternfall',act('Lanternfall')); T(0.45); tapz('door-maker'); step(1.4); allst(2); ok('BACK','back-again' in eggs()); out(); tapz('t-rumble'); pg.locator('#gw-ask [data-ask=yes]').click(); film(1,1.4); step(1.5); ok('up again, the short way',act('LongTable')); T(0.45)
    tapz('garden'); time.sleep(3.2); step(1.5); tapz('door-toybox'); step(1.4); stat('woody'); ok('two of them','the-other-woody' in eggs()); out(); tapz('up'); time.sleep(3.2); step(1.5)
    E("()=>GW.SmudgeDay.home()"); film(1,1.6); step(2); ok('home to Griffinwood',not act('LongTable') and not act('TallGarden')); T(0.45)
    for d,who in enumerate(['bracken','butterbur','cairn','bramley',None]):
        E("d=>{__gwScene.dayCount=d}",d); T(0.45); E("d=>{__gwScene.dayCount=d}",d); step(1); w=E("()=>GW.Visits._s().who"); ok('visitor '+str(who),w==who,w)
        if who: E("()=>{for(let i=0;i<3;i++) GW.Visits._s().im._tap()}"); ok('  in the villagers list',E("()=>GW.Visits.list().length")==1); ok('  not standing on a villager\'s spot',E("()=>{const s=GW.World.plan().spots,k=GW.Visits._s().blk; return !Object.values(s).some(v=>Math.round(v.gx)+','+Math.round(v.gy)===k)}"))
    ok('a visit','a-visit' in eggs() and M('visited')); E("()=>{__gwScene.dayCount=3}"); T(0.72); step(.6); ok('gone home for supper',E("()=>GW.Visits._s().who===null&&!GW.Visits._s().blk")); T(0.45); E("()=>{GW.Christmas.always=true; GW.Season.set('winter')}"); step(1.5); ok('makes room for the Christmas tree',E("()=>GW.Visits._s().who==='bramley'&&GW.Visits._s().q[0]<0")); E("()=>{GW.Christmas.always=false; GW.Christmas.dates=()=>false; GW.Season.set('spring')}"); step(1.5)
    tap('bag'); ok('the bag knows two places',pg.locator('#gw-ask [data-ask=more]').count()==1); bx=pg.locator('#gw-ask [data-ask=no]').bounding_box(); ok('and fits the phone',bx['y']+bx['height']<=760); pg.locator('#gw-ask [data-ask=more]').click(); film(1,1.4); step(1.5); ok('straight to Bigmorrow',act('LongTable')); E("()=>GW.SmudgeDay.home()"); film(1,1.6); step(1.5)
    ok('four new chats',E("()=>GW.Chats.open().filter(i=>/^(hill-green|pumpkins-all|wave-back|moss-proper)/.test(i)).length")==4)
    new=['a-lift-home','in-a-teacup','salt-please','butter-slide','across-the-milk','dew-upside-down','rain-on-request','birds-in-him','bookworm','gentle-top','marks-on-the-wall','dear-smudge','will-be-back','back-again','a-visit','the-other-woody']; g=eggs(); ok('sixteen new eggs',all(n in g for n in new),[n for n in new if n not in g]); ok('in the Embermarch book',set(E("ns=>ns.map(n=>GW.Journal.regionOf(n))",new))=={'march'})
    d=E("()=>{const c=GW.Journal.bestiary(), n={}; c.forEach(x=>n[x.id]=(n[x.id]||0)+1); return [c.length,Object.keys(n).filter(i=>n[i]>1),c.filter(x=>['butter-mouse','sugar-ant','bumblebus','dew-keeper'].includes(x.id)&&x.seen).length]}"); ok('bestiary 148, no duplicates, 4 seen',d==[148,[],4],d)
    E("()=>GW.Journal.open('march')"); time.sleep(1); pg.locator('[data-do=film-kept]').first.scroll_into_view_if_needed(); pg.screenshot(path=OUT+'/story55_phone.png'); pg.locator('[data-do=film-kept]').first.click(); time.sleep(1); ok('film from the book',E("()=>GW.Cutscene.active()")); pg.locator('#gw-cutscene button').click(); time.sleep(.8)
    E("()=>GW.Journal.reset('eggs')"); time.sleep(1.5); pg.wait_for_function('window.__ready',timeout=90000); E("()=>__step(500)"); ok('egg reset: back in the teacup',E("()=>!GW.March.has('home')&&GW.LongTable.where('moss',0.4)==='cup'&&GW.Visits.now(0.45)===null"))
    print('page errs',list(dict.fromkeys(errs))[:6]); print('FAILED',bad); b.close()
