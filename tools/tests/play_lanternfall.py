"""Plays v54 through at phone size: the pipe, the three High Pools in any order, pepper and the sneeze, the night market's four games, your own
lantern, everybody in one place, the prizes at home, Smudge the lamplighter, the book, egg reset."""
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
    def click(z): return E("z=>{const M=['Embermarch','Lanternfall','HighPools'].map(k=>GW[k]).find(m=>m.active()),q=M._zones().find(q=>q.id===z); if(!q) return 'NOZONE'; if(q.off) return 'OFF'; const hit=M._click((q.x0+q.x1)/2,(q.y0+q.y1)/2); return (hit===z?'':'['+hit+'] ')+(M._state().lastSaid||'')}",z)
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
    def sc(js): return E("()=>{const s=['Embermarch','Lanternfall','HighPools'].map(k=>GW[k]).find(m=>m.active())._state(); return "+js+"}")
    def run(n): E("n=>{for(let i=0;i<n;i++)__step(100)}",n)
    def hop(z,to): s=click(z); time.sleep(3.2); step(1.5); ok('to '+to,act(to),s[:60])
    E("()=>{['door'].forEach(k=>GW.East.set(k)); ['awake','trowel','specs','scarf','packed','flown'].forEach(k=>GW.March.set(k)); GW.LazyIsles.ensure('road'); GW.Embermarch.enter({fade:false});}"); step(1); T(0.4)
    # the road
    s=click('pipe'); ok('the pipe waits for friends',not M('road') and 'more than one' in s,s[:60]); s=click('sign'); ok('road shut',act('Embermarch') and 'SHUT' in s)
    E("()=>['cinder','pudding','tumble','friends'].forEach(k=>GW.March.set(k))"); [click('pipe') for _ in range(3)]; ok('the pipe',M('road') and 'combed-grass' in eggs()); hop('sign','Lanternfall'); T(0.4)
    # cold and dark
    ok('no water, no light',not sc("s.w.some(w=>w.o.visible!==false)") and not sc("s.boil.visible===false")); Z=E("()=>GW.Lanternfall._zones().filter(z=>!z.off).map(z=>z.id)"); cov=[(z,click(z)[:30]) for z in Z if not z.startswith('door') and z not in('up','road','mountains','bath','maker')]; print('   covered:',[q for q in cov if q[1].startswith('[')]); E("()=>{GW.Interior.isOpen()&&GW.Interior.close();GW.Market.close()}"); step(1.5)
    ok('no pepper yet',not M('pepper')); s=click('door-boiler'); ok('the boiler has no water',room() is None and act('Lanternfall'),s[:60]); s=click('stall-duck'); ok('shut',not E("()=>GW.Market.active()"),s[:40]); T(0.9); s=click('stall-duck'); ok('shut at night too, before the flame',not E("()=>GW.Market.active()")); T(0.4)
    click('door-bath'); step(1.4); ok('bathhouse',room()=='lantern-bath'); allst(3); ok('the duck','giant-duck' in eggs()); out(); click('door-maker'); step(1.4); ok('maker',room()=='lantern-maker'); allst(2); ok('no lantern until they are lit',not M('mylantern') and 'own-lantern' not in eggs()); out()
    hop('up','HighPools'); T(0.4)
    Z=E("()=>GW.HighPools._zones().filter(z=>!z.off).map(z=>z.id)"); cov=[(z,E("z=>{const M=GW.HighPools,q=M._zones().find(q=>q.id===z),P=(q.x0+q.x1)/2,R=(q.y0+q.y1)/2; let b=null; M._zones().forEach(w=>{ if(w.off||P<w.x0||P>w.x1||R<w.y0||R>w.y1) return; if(!b||w.pri>b.pri||(w.pri===b.pri&&w.area<b.area)) b=w;}); return b.id}",z)) for z in Z]; print('   covered:',[q for q in cov if q[0]!=q[1]])
    # one: a better hat
    click('monkey1'); click('hat-bucket'); s=click('monkey1'); ok('not the bucket',not M('plug') and 'Dark' in s,s[:50]); click('hat-leaf'); click('monkey1'); ok('not the leaf',not M('plug')); click('hat-cosy'); click('monkey1'); ok('the cosy',M('plug') and 'better-hat' in eggs()); step(.6); ok('pool one fills',E("()=>GW.March.water(1)&&!GW.March.water(2)") and sc("s.w.filter(w=>w.n===1).every(w=>w.o.visible!==false)&&s.w.filter(w=>w.n===2).every(w=>w.o.visible===false)"))
    # three before two: any order
    s=click('sponge'); ok('too heavy alone',not M('sponge')); [click('y-'+k) for k in ('smudge','tumble')]; click('y-cinder'); run(60); click('y-cinder'); click('y-pudding'); step(1); click('y-pudding'); run(80); [click('sponge') for _ in range(3)]; ok('POP',M('sponge') and 'sponge-pop' in eggs()); run(20); ok('still no water in pool three',not E("()=>GW.March.water(3)") and not M('springs'))
    s=click('rock0'); ok('not from the bottom',not sc("s.rocks[0].gone"),s[:40]); [click('rock%d'%k) for k in (4,3,2,1,0)]; ok('un-piled',M('rocks') and 'un-pile' in eggs()); ok('the springs are running',M('springs')); run(20); ok('teenagers gone',click('t-clove')=='OFF'); ok('monkeys out, appalled',sc("s.mk.filter(o=>o.k!==1).every(o=>o.keys.out.includes(o.img.key))"),sc("s.mk.map(o=>o.img.key)")); s=click('towels'); ok('no soak in cold water','good-long-soak' not in eggs())
    time.sleep(1.6); hop('down','Lanternfall'); T(0.4); ok('water in town',sc("s.w.every(w=>w.o.visible!==false)")); ok('small dragons have gone in',click('y-smudge')=='OFF')
    # the boiler
    click('door-boiler'); step(1.4); ok('boiler room',room()=='lantern-boiler'); stat('boiler',5); ok('trying is not enough',not M('flame') and not E("()=>GW.Cutscene.active()")); allst(1); out(); click('stall-toast'); ok('pepper',M('pepper')); click('stall-toast'); [click('t-'+k) for k in ('clove','rumble','sorrel')]; ok('cool','cool-teens' in eggs())
    click('door-boiler'); step(1.4); stat('boiler'); time.sleep(1); ok('the sneeze',E("()=>GW.Cutscene.active()")); film(4,1.0); time.sleep(1); step(2.5); ok('lit',M('flame') and 'first-flame' in eggs()); ok('out again, at dusk',room() is None and E("()=>__gwScene.timeOfDay>0.7&&__gwScene.timeOfDay<0.8"),E("()=>[__gwScene.timeOfDay,GW.Interior.current&&GW.Interior.current()]")); run(80); ok('all the lanterns',sc("s.lan.every(l=>/1$/.test(l.im.key))"),sc("s.up"))
    # the market
    T(0.85); click('stall-toast'); [click('stall-yesterday') for _ in range(4)]; ok('toast and yesterday','toasted-something' in eggs() and 'fortune-yesterday' in eggs())
    click('stall-duck'); ok('ducks',E("()=>GW.Market.active()")); bx=pg.locator('#gw-market [data-market=close]').bounding_box(); ok('card fits the phone',bx['height']>=44 and bx['y']+bx['height']<=760,bx); E("()=>{const g=GW.Market._g; g.ducks[0].x=20; g.ducks.forEach((d,i)=>{if(i)d.x=20}); GW.Market._games.duck.hook(g)}"); ok('a miss is only a miss',E("()=>GW.Market._g.n")==0); time.sleep(1)
    for _ in range(3): E("()=>{const g=GW.Market._g,d=g.ducks.find(d=>!d.up); d.x=90; g.hk=0; GW.Market._games.duck.hook(g)}"); time.sleep(.3)
    time.sleep(1.2); ok('three ducks',M('pz-duck') and 'hook-a-duck' in eggs()); pg.screenshot(path=OUT+'/mk_win.png'); pg.locator('#gw-market [data-market=close]').click(); ok('closed',not E("()=>GW.Market.active()"))
    click('stall-mask'); time.sleep(2.2); w=E("()=>GW.Market._g.want"); pg.locator('#gw-market [data-mask="%d"]'%((w+1)%4)).click(); ok('wrong face, another look',E("()=>GW.Market._g.n")==0); time.sleep(3.8)
    for _ in range(3): w=E("()=>GW.Market._g.want"); pg.locator('#gw-market [data-mask="%d"]'%w).click(); time.sleep(3.6)
    ok('faces',M('pz-mask') and 'right-mask' in eggs()); E("()=>GW.Market.close()")
    click('stall-tune'); time.sleep(2.6); k=E("()=>GW.Market._g.seq[0]"); pg.locator('#gw-market [data-tune="%d"]'%((k+1)%4)).click(); time.sleep(3.8)
    for n in range(3):
        for k in E("()=>GW.Market._g.seq.slice()"): pg.locator('#gw-market [data-tune="%d"]'%k).click(); time.sleep(.15)
        time.sleep(1.0+.8+(3+n)*.75)
    ok('tune',M('pz-paper') and 'lantern-tune' in eggs()); E("()=>GW.Market.close()")
    click('stall-wind'); [E("()=>GW.Market._games.wind.turn(GW.Market._g)") for _ in range(10)]; ok('sproing',E("()=>GW.Market._g.p")<0.3); E("()=>{GW.Market._g.p=0.7}"); pg.locator('#gw-market [data-wind=go]').click(); time.sleep(3.4); ok('race',M('pz-wind') and 'wind-up-win' in eggs()); pg.keyboard.press('Escape'); ok('Escape closes',not E("()=>GW.Market.active()"))
    # by day, and the maker
    T(0.4); s=click('stall-duck'); ok('shut by day','DUSK' in s and not E("()=>GW.Market.active()")); click('door-maker'); step(1.4); stat('lan-2'); ok('mine',M('mylantern') and 'own-lantern' in eggs()); stat('lan-0'); allst(2); ok('changed my mind',E("()=>GW.March.get('mylantern')")>=6); out(); step(.6); ok('hung on its post',sc("s.ownL.visible!==false")); click('own'); [click(z) for z in ('bat','cat','footbath','door-boiler')]; step(1.4); ok('warm boiler room',room()=='lantern-boiler'); allst(2); out()
    two=[]
    for t in [0.05,0.2,0.27,0.35,0.44,0.5,0.56,0.6,0.64,0.7,0.75,0.95]:
        T(t); o=E("""()=>{const S=GW.Lanternfall._state(); return Object.values(S.young).filter(q=>q.img.visible!==false).map(q=>q.id).concat(S.teens.filter(q=>q.img.visible!==false).map(q=>q.id),S.wick.img.visible!==false?['wick']:[])}"""); inn=[]
        for r in ('lantern-bath','lantern-boiler','lantern-maker'): inn+=E("([r,t])=>{GW.Interior.go(r); __gwScene.timeOfDay=t; __step(900); __gwScene.timeOfDay=t; __step(100); const s=__mgr.active, v=(r==='lantern-maker'?[]:s.yg).filter(g=>g.im.visible!==false).map(g=>g.id).concat(r==='lantern-maker'&&s.wi.im.visible!==false?['wick']:[],r==='lantern-bath'&&s.yz.visible!==false?['yuzu']:[]); GW.Interior.close(); __step(1500); return v}",[r,t])
        if (GWday:=E("t=>GW.HighPools.where('yuzu',t)",t))=='map': o+=['yuzu']
        two+=[(t,x) for x in inn if x in o]; two+=[(t,'missing',x) for x in ('smudge','cinder','pudding','tumble','wick','yuzu','clove','rumble','sorrel') if x not in inn+o]
    ok('nobody in two places, nobody missing',two==[],two)
    T(0.4); hop('up','HighPools'); T(0.4); click('towels'); ok('a good long soak','good-long-soak' in eggs()); ok('monkeys back in',sc("s.mk.every(o=>/soak/.test(o.img.key))")); [click(z) for z in ('heron','otter','monkey0','y-smudge')]
    same=E("""()=>{const px=k=>{const o=document.createElement('canvas');o.width=k.width;o.height=k.height;const g=o.getContext('2d');g.drawImage(k,0,0);return Array.from(g.getImageData(0,0,k.width,k.height).data).join()}, T=__gwScene.textures, C=GW.Creatures, bad=[], t=k=>px(T.get(k).getSourceImage()), S=GW.HighPools._state();
      ['smudge','cinder','pudding','tumble'].forEach(id=>{ const w=px(C.dragonling(id,2).c); if(t(S.young[id].keys.idle[0])!==w||t('gwi-yl-'+id+'2')!==w) bad.push(id); }); if(t('gwi-lanyz0')!==px(GW.LanternArt.monkey(0,'soak',0).c)||t(S.mk.find(o=>o.k===0).keys.soak[0])!==t('gwi-lanyz0')) bad.push('yuzu'); if(t('gwi-thim-wick0')!==px(GW.DragonArt.thim('wick','idle',0).c)) bad.push('wick'); if(t('sd-smudge2')!==t(S.young.smudge.keys.idle[0])) bad.push('smudge at home'); return bad}"""); ok('the same inside, outside and at home',same==[],same)
    hop('down','Lanternfall'); hop('road','Embermarch'); click('moss'); pg.locator('#gw-ask [data-ask=yes]').click(); film(1,1.6); step(2)
    ok('home, with the prizes',E("()=>['duck','mask','paper'].every(k=>!!GW.Prizes._s().it[k])")); T(0.72); step(.6); ok('lighting the lamp',E("()=>GW.SmudgeDay.lighting()") and v('sm')); tap('sm'); ok('lamplighter','lamp-lighter' in eggs()); T(0.9); ok('on the roof at night',not E("()=>GW.SmudgeDay.offRoof()")); T(0.4)
    E("()=>GW.Interior.go('cottage')"); step(1.4); ok('wind-up dragon on the rug',E("()=>{const q=__mgr.active.dyn; for(let X=0;X<400;X+=5) for(let Y=0;Y<330;Y+=5) for(const f of q){const h=f(X,Y); if(h&&h.s&&h.s.id==='pz-wind'){h.s.fn(); return true;}} return false}")); E("()=>GW.Interior.close()"); step(1.6)
    ok('three new chats',E("()=>GW.Chats.open().filter(i=>/^(lamp-smudge|mask-statue|duck-fountain)/.test(i)).length")==3)
    new=['combed-grass','better-hat','un-pile','sponge-pop','good-long-soak','first-flame','giant-duck','own-lantern','cool-teens','toasted-something','fortune-yesterday','hook-a-duck','right-mask','lantern-tune','wind-up-win','lamp-lighter']; g=eggs(); ok('sixteen new eggs',all(n in g for n in new),[n for n in new if n not in g]); ok('in the Embermarch book',set(E("ns=>ns.map(n=>GW.Journal.regionOf(n))",new))=={'march'})
    d=E("()=>{const c=GW.Journal.bestiary(), n={}; c.forEach(x=>n[x.id]=(n[x.id]||0)+1); return [c.length,Object.keys(n).filter(i=>n[i]>1),c.filter(x=>['towel-heron','soap-otter','lantern-bat','dumpling-cat'].includes(x.id)&&x.seen).length]}"); ok('bestiary 144, no duplicates, 4 seen',d==[144,[],4],d)
    E("()=>GW.Journal.open('march')"); time.sleep(1); pg.locator('[data-do=film-flame]').first.scroll_into_view_if_needed(); pg.screenshot(path=OUT+'/story54_phone.png'); pg.locator('[data-do=film-flame]').first.click(); time.sleep(1); ok('film from the book',E("()=>GW.Cutscene.active()")); pg.locator('#gw-cutscene button').click(); time.sleep(.8)
    E("()=>GW.Journal.reset('eggs')"); time.sleep(1.5); pg.wait_for_function('window.__ready',timeout=90000); E("()=>__step(500)"); ok('egg reset: dark again, prizes back at the market',E("()=>!GW.March.has('flame')&&!GW.March.has('pz-duck')&&!GW.March.get('mylantern')&&!GW.Prizes._s().it.duck"))
    print('page errs',list(dict.fromkeys(errs))[:6]); print('FAILED',bad); b.close()
