from _paths import HERE, REPO, OUT
# render an interior room as the scene sees it (all live images composited) at several moments. usage: iroom.py room t0 out_prefix steps_ms...
import mimetypes,sys,base64,json
from playwright.sync_api import sync_playwright
R=REPO
room=sys.argv[1]; t0=float(sys.argv[2]); pre=sys.argv[3]; steps=[int(x) for x in sys.argv[4:]] or [500]
JS=open(HERE+'/icomp.js').read()
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.on('console',lambda m: errs.append(m.text[:500]) if m.type=='error' else None)
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose3.js').read(),content_type='application/javascript')
        path=u.split('x.test/')[1].split('?')[0] or 'index.html'
        try: r.fulfill(body=open(R+'/'+path,'rb').read(),content_type=mimetypes.guess_type(path)[0])
        except FileNotFoundError: r.fulfill(status=404,body='')
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=90000)
    E=pg.evaluate; pg.add_script_tag(content=JS)
    import os; E(os.environ.get('PRE','()=>0')); E(f"()=>{{__step(500); __gwScene.timeOfDay={t0}; window.__mark=__objs.length; GW.Interior.go('{room}'); __step(400);}}")
    for n,ms in enumerate(steps):
        E(f"__step({ms})")
        d=E("()=>__comp(__mark)")
        open(f'{OUT}/{pre}_{n}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print(E('window.__cdbg'));print('ierr',E("window.__ierr"),'errs',errs[:3])
    b.close()
