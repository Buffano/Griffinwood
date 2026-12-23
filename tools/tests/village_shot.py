"""python3 village_shot.py name [t] [x y w h] ["js to run first"] : the village map, composited from the stand-in's images (no tints, no additive glows)."""
from _paths import HERE, REPO, OUT
import mimetypes, sys, time
from playwright.sync_api import sync_playwright
name=sys.argv[1]; t=float(sys.argv[2]) if len(sys.argv)>2 else 0.45
v=[float(a) for a in sys.argv[3:7]] if len(sys.argv)>6 else [-500,250,1300,800]
js=sys.argv[7] if len(sys.argv)>7 else ''
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1300,'height':900}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose4.js').read(),content_type='application/javascript')
        path=u.split('x.test/')[1].split('?')[0] or 'index.html'
        try: r.fulfill(body=open(REPO+'/'+path,'rb').read(),content_type=mimetypes.guess_type(path)[0])
        except FileNotFoundError: r.fulfill(status=404,body='')
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=90000)
    E=pg.evaluate; E("(t)=>{__step(500); __gwScene.timeOfDay=t; __step(500)}",t)
    if js: print(E(js)); time.sleep(1.2); E("()=>__step(300)")
    print(E("""([x,y,w,h])=>{ const c=document.createElement('canvas'); c.id='vshot'; c.width=w; c.height=h; c.style.cssText='position:fixed;left:0;top:0;z-index:999999;background:#223'; const g=c.getContext('2d'); g.imageSmoothingEnabled=false; let n=0;
      const L=(window.__objs||[]).filter(o=>!o.dead&&o.visible!==false&&typeof o.key==='string'&&__gwScene.textures.exists(o.key)&&o.depth<900000&&(o.blendMode||0)!==1).map((o,i)=>[o,i]).sort((a,b)=>(a[0].depth-b[0].depth)||a[1]-b[1]);
      for(const [o] of L){ const T=__gwScene.textures.get(o.key), im=T.getSourceImage(); const f=T.get(o.frame==null?'__BASE':o.frame)||{}; const cw=f.cutWidth||im.width,ch=f.cutHeight||im.height; if(!cw||!im.width) continue; const sx=+o.scaleX||1,sy=+o.scaleY||1, dw=cw*sx, dh=ch*sy; const X=o.x-dw*o.ox-x,Y=o.y-dh*o.oy-y; if(X>w||Y>h||X+dw<0||Y+dh<0) continue; g.globalAlpha=Math.max(0,Math.min(1,+o.alpha)); try{ g.save(); if(o.flipX){ g.translate(X+dw,Y); g.scale(-1,1); g.drawImage(im,f.cutX||0,f.cutY||0,cw,ch,0,0,dw,dh);} else g.drawImage(im,f.cutX||0,f.cutY||0,cw,ch,X,Y,dw,dh); g.restore(); n++; }catch(e){} }
      document.body.appendChild(c); return n; }""",v))
    pg.locator('#vshot').screenshot(path=f'{OUT}/{name}.png'); print('errs',errs[:5]); b.close()
