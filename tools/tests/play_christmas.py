# v52.1: Christmas (js/christmas.js): only in winter and only in season, everything tidied away afterwards, and nobody walled in
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import HERE, REPO, OUT
import mimetypes
from playwright.sync_api import sync_playwright
FAILED=[]
def ok(n,c,x=''):
    print('ok ' if c else 'XX ',n,x); (None if c else FAILED.append(n))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.on('console',lambda m: errs.append(m.text[:220]) if m.type in('error','warning') and 'willRead' not in m.text else None)
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose3.js').read(),content_type='application/javascript')
        path=u.split('x.test/')[1].split('?')[0] or 'index.html'
        try: r.fulfill(body=open(REPO+'/'+path,'rb').read(),content_type=mimetypes.guess_type(path)[0])
        except FileNotFoundError: r.fulfill(status=404,body='')
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=90000); E=pg.evaluate; E('()=>__step(500)')
    ok('dates', E("()=>[[2026,10,30],[2026,11,1],[2026,11,25],[2027,0,6],[2027,0,7],[2027,6,1]].map(d=>GW.Christmas.dates(new Date(...d))).join()")=='false,true,true,true,false,false')
    n0=E("()=>__objs.filter(o=>!o.dead).length"); E("()=>{GW.Christmas.dates=()=>false; GW.Season.set('winter'); __step(500)}"); ok('winter in any other month is as it was', not E("()=>GW.Christmas.up()"))
    E("()=>{GW.Christmas.always=true; __step(500)}"); ok('up in winter', E("()=>GW.Christmas.up()")); ok('the button has a tree', E("()=>GW.Season.icon()")=='\U0001F384')
    ok('it snows to begin with', E("()=>GW.Weather.state().forced")=='rain'); E("()=>{for(let i=0;i<90;i++)__step(1000)}"); ok('and then does as it likes', E("()=>GW.Weather.state().forced") is None)
    ok('every spot can still be walked to', E("""()=>{const s=GW.World.plan().spots, bad=[]; Object.entries(s).forEach(([k,v])=>{ const c={gx:Math.round(v.gx),gy:Math.round(v.gy)}; if(['21,10','20,10','21,9','20,11','24,25'].includes(c.gx+','+c.gy)) bad.push(k); }); return bad;}""")==[], E("()=>Object.entries(GW.World.plan().spots).filter(([k,v])=>['21,10','20,10','21,9','20,11','24,25'].includes(Math.round(v.gx)+','+Math.round(v.gy))).map(q=>q[0])"))
    r=E("""()=>{const taps=__objs.filter(o=>!o.dead&&/^xm-/.test(o.key||'')&&o._h&&o._h.pointerup); return taps.length;}"""); print('   tappable (if the stand-in records it):',r)
    ok('christmas chats', E("()=>GW.Chats.open().filter(i=>/^xmas/.test(i)).length")==4)
    E("()=>{ __gwScene.timeOfDay=0.95; for(let i=0;i<400;i++) __step(100); }"); ok('hours of it, no errors', not errs, errs[:5])
    E("()=>{ GW.Season.set('spring'); __step(500); }"); ok('put away in spring', not E("()=>GW.Christmas.up()") and E("()=>__objs.filter(o=>!o.dead&&/^xm-/.test(o.key||'')).length")==0 and E("()=>['xm-tree','xm-qtree','xm-bow','xm-sleigh'].every(k=>!__gwScene.textures.exists(k))"))
    E("()=>{ for(let i=0;i<6;i++){ GW.Season.set(i%2?'spring':'winter'); __step(400);} }"); ok('up and down again and again', not errs, errs[:5]); print('FAILED',FAILED); b.close()
