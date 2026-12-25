"""Plays v53 through at phone size: Smudge wakes, three things to find, the flight, Embermarch (hills, comb, three small dragons, three rooms),
home and back, one drawing and one place for everybody, the new book, egg reset."""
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
    def click(z): return E("z=>{const M=GW.Embermarch,q=M._zones().find(q=>q.id===z); if(!q) return 'NOZONE'; if(q.off) return 'OFF'; const hit=M._click((q.x0+q.x1)/2,(q.y0+q.y1)/2); return (hit===z?'':'['+hit+'] ')+(M._state().lastSaid||'')}",z)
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
    ok('asleep until the hoard is open',not E("()=>GW.SmudgeDay.ready()") and not E("()=>GW.SmudgeDay.wake()")); T(0.45)
    E("()=>GW.East.set('door')"); step(2); ok('ready',E("()=>GW.SmudgeDay.ready()")); before=E("()=>GW.World.plan().spots?Object.keys(GW.World.plan().spots).length:0")
    # waking
    ok('the first film starts',E("()=>GW.SmudgeDay.wake()")); ok('one at a time',not E("()=>GW.SmudgeDay.wake()")); time.sleep(1.2); sk=pg.locator('#gw-cutscene button').bounding_box(); ok('skip is big enough, and on the screen',sk['height']>=44 and sk['width']>=44 and sk['x']+sk['width']<=390,sk); film(3); step(1)
    ok('awake',M('awake') and 'smudge-down' in eggs()); ok('Mother Moss, her bag, the trowel and Smudge are there',all(v(k) for k in ('ms','sm','bag','tr'))); ok('not on the roof too',E("()=>GW.SmudgeDay.offRoof()")); ok('Moss is not also gardening',E("()=>GW.Creatures.summon('mother-moss')")==False)
    ok('villagers can still get everywhere',E("""()=>{const W=GW.World, b=__gwScene.world?__gwScene.world.blocked:null, s=W.plan().spots, bad=Object.entries(s).filter(([k,v])=>Math.round(v.gx)===23&&Math.round(v.gy)===19).map(e=>e[0]); return bad.length}""")==0)
    t=tap('ms'); ok('she says what is missing','trowel' in t,t[:80]); t=tap('ms'); ok('and what else','spectacles' in t); t=tap('ms'); ok('and what else again','scarf' in t)
    tap('tr'); ok('the throne is taken',not M('trowel')); t=tap('tr'); ok('a pumpkin instead',M('trowel') and '1 of 3' in t,t[-90:]); step(.5); ok('trowel gone',not v('tr'))
    for rm,k,x,y in (('greenhouse','specs',95,92),('royal','scarf',None,None)):
        E("r=>GW.Interior.go(r)",rm); step(1.2); ok(rm,room()==rm)
        if x is None: x,y=E("()=>{const sc=__mgr.active; let r=null; for(let X=0;X<400&&!r;X+=4) for(let Y=0;Y<330&&!r;Y+=4) for(const f of sc.dyn){ const h=f(X,Y); if(h&&h.s&&h.s.id==='sd-scarf'){ r=[X,Y]; break; } } return r}")
        E("([x,y])=>{const sc=__mgr.active,q=sc.toScreen(x,y); sc.tap(q[0],q[1]); __step(300)}",[x,y]); ok('found the '+k,M(k)); E("()=>GW.Interior.close()"); step(1.6)
    E("()=>GW.Interior.go('greenhouse')"); step(1); ok('the windows are gone now',E("()=>__mgr.active.dyn.every(f=>{const h=f(95,92);return !h||!h.s||h.s.id!=='sd-specs'})")); E("()=>GW.Interior.close()"); step(1.6)
    t=tap('ms'); ok('packed',M('packed') and 'moss-packed' in eggs(),t[:60]); tap('ms'); ok('she asks',pg.locator('#gw-ask').count()==1); pg.screenshot(path=OUT+'/ask_phone.png'); pg.locator('#gw-ask [data-ask=no]').click(); ok('not just yet',pg.locator('#gw-ask').count()==0 and not E("()=>GW.Cutscene.active()"))
    tap('ms'); pg.locator('#gw-ask [data-ask=yes]').click(); time.sleep(1); ok('the flight',E("()=>GW.Cutscene.active()")); film(5,1.0); step(2); ok('landed',E("()=>GW.Embermarch.active()") and M('flown') and 'not-a-shawl' in eggs()); T(0.45)
    ok('nobody left behind on the green',not v('ms') and not v('sm')); ok('no Moss in the gardens at home',E("()=>GW.Creatures.summon('mother-moss')")==False)
    Z=E("()=>GW.Embermarch._zones().filter(z=>!z.off).map(z=>z.id)"); hid=[(z,click(z)[:40]) for z in Z if not z.startswith('door') and z not in('moss','mountains') and not z.startswith('hill')]; print('   covered:',[q for q in hid if q[1].startswith('[')])
    E("()=>GW.Interior.isOpen()&&GW.Interior.close()"); step(1.5)
    click('moss'); ok('going home is offered',pg.locator('#gw-ask').count()==1); pg.locator('#gw-ask [data-ask=no]').click()
    [click('hill0') for _ in range(4)]; ok('lean on a hill','leaning-hill' in eggs()); E("()=>{GW.Embermarch._state().hills[1].wait=1; __step(100); __step(100)}"); s=click('hill1'); ok('a hill turns over','hill-turns-over' in eggs(),s[:50]); E('()=>{for(let i=0;i<80;i++)__step(100)}'); ok('and settles',E("()=>GW.Embermarch._state().hills[1].turn<=0"))
    [click('comb') for _ in range(3)]; ok('a comb-over','a-comb-over' in eggs()); ok('the wing is not shown yet',click('door-hill')=='OFF')
    # friends (a zone moves with its dragon; wait until she is standing still)
    for _ in range(6): click('y-cinder'); step(3)
    ok('Cinder caught',M('cinder')); ok('the ball is not in Tumble\'s hands yet','round' in click('y-tumble').lower()); click('seed'); step(.3); ok('ball gone from the grass',click('seed')=='OFF'); click('y-tumble'); ok('Tumble',M('tumble'))
    E("()=>{GW.Embermarch._state().blown=0}"); click('dand'); time.sleep(4.6); step(1); ok('Pudding sneezes awake',M('pudding')); time.sleep(4.4); step(3); ok('friends',M('friends') and 'his-own-size' in eggs()); ok('Smudge says things while playing','Smudge' in click('y-smudge')); step(3)
    # rooms
    s=click('door-hill'); step(1.4); ok('under the wing',room()=='march-hill',s[:40]); allst(2); ok('here, here, here',M('hollow') and 'under-the-wing' in eggs()); out(); ok('out again',room() is None)
    click('door-scale'); step(1.4); ok('tea',room()=='march-scale'); allst(4); ok('tea egg','tea-thimble' in eggs()); out()
    click('door-kitchen'); step(1.4); ok('kitchen',room()=='march-kitchen'); stat('pan',2); ok('two goes are not enough','just-in-case' not in eggs()); stat('pan'); allst(3); step(3); ok('pancake','just-in-case' in eggs()); out()
    for z in ('cricket','vole','lark','post','sign','cake','bag','mountains'): click(z)
    two=[]
    for t in [0.05,0.15,0.21,0.26,0.35,0.5,0.7,0.79,0.95]:
        T(t); o=E("""()=>{const S=GW.Embermarch._state(); return Object.values(S.young).filter(q=>q.img.visible!==false).map(q=>q.id).concat(S.thims.filter(q=>q.img.visible!==false).map(q=>q.id))}"""); inn=[]
        for r in ('march-hill','march-kitchen'): inn+=E("([r,t])=>{GW.Interior.go(r); __gwScene.timeOfDay=t; __step(900); __gwScene.timeOfDay=t; __step(100); const s=__mgr.active, v=(s.yg||[]).filter(g=>g.im.visible!==false).map(g=>g.id).concat(r==='march-kitchen'&&s.tan.im.visible!==false?['tansy']:[]); GW.Interior.close(); __step(1500); return v}",[r,t])
        two+=[(t,x) for x in inn if x in o]; two+=[(t,'missing',x) for x in ('smudge','cinder','pudding','tumble','tansy','nib','fenn') if x not in inn+o]
    ok('nobody in two places, nobody missing',two==[],two)
    same=E("""()=>{const px=k=>{const o=document.createElement('canvas');o.width=k.width;o.height=k.height;const g=o.getContext('2d');g.drawImage(k,0,0);return Array.from(g.getImageData(0,0,k.width,k.height).data).join()}, T=__gwScene.textures, C=GW.Creatures, D=GW.DragonArt, S=GW.Embermarch._state(), bad=[], t=k=>px(T.get(k).getSourceImage());
      ['smudge','cinder','pudding','tumble'].forEach(id=>{ if(t(S.young[id].keys.sleep[0])!==px(C.dragonling(id,0).c)||t('gwi-young-'+id+'0')!==px(C.dragonling(id,0).c)) bad.push(id); }); if(t('sd-smudge2')!==t(S.young.smudge.keys.idle[0])) bad.push('smudge at home'); if(t('sd-moss0')!==t(S.moss.keys.idle[0])) bad.push('moss'); ['tansy','h1','h2'].forEach(id=>{ if(t('gwi-thim-'+id+'0')!==px(D.thim(id,'idle',0).c)) bad.push(id); }); return bad}"""); ok('the same inside, outside and at home',same==[],same)
    # home, and back again
    T(0.45); click('moss'); pg.locator('#gw-ask [data-ask=yes]').click(); film(1,1.6); step(2); ok('home',not E("()=>GW.Embermarch.active()")); ok('Smudge on the green by day, the bag too, no Moss',v('sm') and v('bag') and not v('ms')); T(0.9); step(1); ok('on his roof by night',not v('sm') and not E("()=>GW.SmudgeDay.offRoof()")); T(0.45)
    tap('sm'); tap('bag'); pg.locator('#gw-ask [data-ask=yes]').click(); film(1,1.6); step(2); ok('back again, the short way',E("()=>GW.Embermarch.active()") and E("()=>GW.Embermarch._state().play===1")); E("()=>GW.Embermarch.leave({fade:false})"); step(2)
    ok('three new chats',E("()=>GW.Chats.open().filter(i=>/^(smudge-|moss-flew)/.test(i)).length")==3)
    new=['smudge-down','moss-packed','not-a-shawl','leaning-hill','hill-turns-over','a-comb-over','his-own-size','tea-thimble','just-in-case','under-the-wing']; g=eggs(); ok('ten new eggs',all(n in g for n in new),[n for n in new if n not in g]); ok('in the new book',set(E("ns=>ns.map(n=>GW.Journal.regionOf(n))",new))=={'march'})
    d=E("()=>{const c=GW.Journal.bestiary(), n={}; c.forEach(x=>n[x.id]=(n[x.id]||0)+1); return [c.length,Object.keys(n).filter(i=>n[i]>1),c.filter(x=>['brass-cricket','hay-vole','kettle-lark'].includes(x.id)&&x.seen).length]}"); ok('bestiary 140, no duplicates, 3 seen',d==[140,[],3],d)
    sh=pg.locator('#gwj-shelf').bounding_box(); hud=E("()=>{const r=document.getElementById('gwj-shelf').parentElement.getBoundingClientRect(); return [r.left,r.right]}"); ok('ten books fit the phone',sh and sh['x']>=0 and sh['x']+sh['width']<=390,(sh,hud)); pg.screenshot(path=OUT+'/shelf_phone.png')
    E("()=>GW.Journal.open('march')"); time.sleep(1); pg.screenshot(path=OUT+'/story53_phone.png'); ok('watch it again',pg.locator('[data-do=film-flight]').count()>=1); pg.locator('[data-do=film-flight]').first.click(); time.sleep(1); ok('film from the book',E("()=>GW.Cutscene.active()")); pg.locator('#gw-cutscene button').click(); time.sleep(.8); ok('skipped, and still at home',pg.locator('#gw-cutscene').count()==0 and not E("()=>GW.Embermarch.active()"))
    E("()=>GW.Journal.reset('eggs')"); time.sleep(1.5); pg.wait_for_function('window.__ready',timeout=90000); ok('egg reset: asleep on the roof again',E("()=>!GW.March.has('awake')&&!GW.SmudgeDay.offRoof()"))
    print('page errs',list(dict.fromkeys(errs))[:6]); print('FAILED',bad); b.close()
