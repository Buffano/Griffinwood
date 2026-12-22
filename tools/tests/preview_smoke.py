from _paths import HERE, REPO, OUT
import sys
from playwright.sync_api import sync_playwright
F=sys.argv[1]; BT=sys.argv[2:]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose.js').read(),content_type='application/javascript')
        if u.startswith('http://x.test/'): return r.fulfill(body=open(F).read(),content_type='text/html')
        r.fulfill(status=404,body='')
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=90000)
    pg.evaluate('__step(1000)')
    for bt in BT:
        pg.evaluate(f"[...document.querySelectorAll('button')].find(b=>b.textContent===\"{bt}\").click()")
        for k in range(14): pg.wait_for_timeout(700); pg.evaluate('__step(300)')
        print(bt, pg.evaluate("({u:GW.Under.current(),room:GW.Interior.current(),found:GW.Under.foundCount(),clues:GW.DigMystery.count()})"))
    print('errs', errs[:5]); b.close()
