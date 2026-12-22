from _paths import HERE, REPO, OUT
import mimetypes,sys
from playwright.sync_api import sync_playwright
R=sys.argv[1] if len(sys.argv)>1 else REPO
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page()
    errs=[]; pg.on('console',lambda m: errs.append(m.text[:200]) if m.type in('warning','error') and 'willReadFrequently' not in m.text else None); pg.on('pageerror',lambda e: errs.append('PAGE '+str(e)[:200]))
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose.js').read(),content_type='application/javascript')
        path=u.split('x.test/')[1].split('?')[0] or 'index.html'
        try: r.fulfill(body=open(R+'/'+path,'rb').read(),content_type=mimetypes.guess_type(path)[0])
        except FileNotFoundError: r.fulfill(status=404,body='')
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=90000)
    E=pg.evaluate
    E('__step(2000)')
    print('total',E("document.getElementById('total').textContent"))
    Z="(id)=>{const m=id.startsWith('g:')?GW.Garden:id.startsWith('n:')?GW.North:GW.Forest; const zid=id.replace(/^[gn]:/,''); const z=m._zones().find(z=>z.id===zid); if(!z) return 'NOZONE '+zid; if(z.off) return 'OFF '+zid; return m._click((z.x0+z.x1)/2,(z.y0+z.y1)/2)}"
    E("GW.North.enter({via:'gate'})"); pg.wait_for_timeout(1500); E('__step(1500)')
    print('north zones', E("GW.North._zones ? GW.North._zones().filter(z=>z.id.startsWith('door-')).map(z=>z.id) : 'n/a'"))
    # shut door gated, others open
    print('shut door (no egg):', E("GW.North.goRoom('shut')"), E("GW.Interior.current()"))
    for h in ['maudie','nettle','new','corwin']:
        r=E("(h)=>GW.North.goRoom(h)",h); E('__step(600)'); print(h,r,E("GW.Interior.current()"), E("GW.Interior.people(GW.Interior.current()).map(p=>[p.name,p.here])"))
        E("GW.Interior.close()"); E('__step(200)')
    # night: people inside
    E("__gwScene.timeOfDay=0.95; __step(800)")
    for h in ['maudie','nettle','new']:
        E("(h)=>GW.North.goRoom(h)",h); E('__step(900)'); print('night',h,E("GW.Interior.current()"), E("GW.Interior.people(GW.Interior.current()).map(p=>[p.name,p.here,p.activity])"))
        E("GW.Interior.close()"); E('__step(200)')
    E("__gwScene.timeOfDay=0.4; __step(500)")
    # find cat egg then open cat house
    E("__gwScene.collectEgg('quay-cat-in-charge')"); E('__step(300)')
    print('cat house after egg:', E("GW.North.goRoom('shut')"), E("GW.Interior.current()")); E('__step(600)'); E("GW.Interior.close()")
    # interior egg through the scene's findEgg
    for k,eid in [('quay-maudie','quay-maudie-fish-window'),('quay-nettle','quay-nettle-map'),('quay-brake','quay-brake-houdini-poster'),('quay-cat','quay-cat-treaty')]:
        E("(k)=>GW.Interior.go(k)",k); E('__step(500)')
        ok=E("""(eid)=>{const sc=GW.Interior._scene?GW.Interior._scene():null; return !!sc}""",eid)
        E("GW.Interior.close()"); E('__step(200)')
    E("GW.North.leave({via:'gate'})"); pg.wait_for_timeout(1500); E('__step(1000)')
    # forest -> key -> garden in the full game
    E("GW.North.enter({via:'gate'})"); pg.wait_for_timeout(1500); E('__step(1500)')
    E("GW.North._goForest()"); pg.wait_for_timeout(1500); E('__step(1500)')
    E("__gwScene.timeOfDay=0.95; __step(500)")
    E(Z,'lantern')
    for i in range(3): E('__step(2500)'); E(Z,'swarm')
    E('__step(3500)'); print('glade',E('GW.Forest.isOpen()'))
    E(Z,'door'); E('__step(3500)')
    print('wrong',E(Z,'kfly-pool'))
    E('__step(3800)')
    for id in ['stream','lantern','pool']: E('__step(2200)'); E(Z,'kfly-'+id)
    E('__step(4500)'); print('door open',E('GW.Forest.doorOpen()'))
    E("__gwScene.timeOfDay=0.4; __step(300)"); print('pass',E('GW.Forest.pass()')); pg.wait_for_timeout(1500); E('__step(1500)')
    print('in garden',E("[GW.Forest.active(),GW.Garden.active(),GW.North.active()]"),'people rows',E("document.getElementById('peopleList').children.length"))
    for t in (0.0,0.25,0.5,0.75): E(f"__gwScene.timeOfDay={t}; __step(1500)")
    E("__gwScene.timeOfDay=0.95; __step(500)")
    print(E(Z,'g:newt'),E(Z,'g:fountain'),E(Z,'g:statue'),E(Z,'g:mat'))
    for i in range(3): E(Z,'g:warden'); E('__step(1000)')
    E(Z,'g:moth'); E('__step(400)'); E(Z,'g:moth'); E('__step(9000)')
    for s in range(4): E("GW.Season.cycle(); __step(1500)")
    print('found',E("document.getElementById('found').textContent"))
    E("GW.Garden.leave()"); pg.wait_for_timeout(1500); E('__step(1000)')
    print('back in wood',E("[GW.Forest.active(),GW.Garden.active()]"))
    E("GW.Forest.leave()"); pg.wait_for_timeout(1500); E('__step(1000)')
    print('on quay',E("[GW.Forest.active(),GW.Garden.active(),GW.North.active()]"))
    E("GW.North.leave({via:'gate'})"); pg.wait_for_timeout(1500); E('__step(1000)')
    print('home',E("[GW.Forest.active(),GW.Garden.active(),GW.North.active()]"))
    rooms=E("GW.Interior.rooms()")
    for r in rooms:
        E("(r)=>{try{GW.Interior.go(r)}catch(e){console.error(r+' '+e.message)}}",r); E('__step(300)'); E("GW.Interior.close&&GW.Interior.close()"); E('__step(100)')
    print('rooms swept',len(rooms))
    E("GW.Journal.open()"); E("GW.Journal.close()")
    print('bestiary',E("GW.Journal.bestiary().length"), E("GW.Journal.bestiary().filter(c=>c.group==='garden').map(c=>[c.id,c.seen])"))
    E("GW.Journal.reset('eggs')"); pg.wait_for_timeout(1500); pg.wait_for_function('window.__ready',timeout=90000)
    print('after reset', E("[localStorage.getItem('griffinwood-forest-v1'), document.getElementById('found').textContent]"))
    print('errors',len(errs)); [print(' ',e) for e in dict.fromkeys(errs)]
    b.close()
