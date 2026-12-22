from _paths import HERE, REPO, OUT
import mimetypes,json
from playwright.sync_api import sync_playwright
R=REPO
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)[:160]))
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose2.js').read(),content_type='application/javascript')
        path=u.split('x.test/')[1].split('?')[0] or 'index.html'
        try: r.fulfill(body=open(R+'/'+path,'rb').read(),content_type=mimetypes.guess_type(path)[0])
        except FileNotFoundError: r.fulfill(status=404,body='')
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=90000)
    E=pg.evaluate; E("__step(1000)")
    rooms=E("GW.Interior.rooms()")
    res={}
    for k in rooms:
        r=E("""(k)=>{ window.__ierr=null; __gwScene.timeOfDay=0.4; try{ if(GW.Interior.isOpen()) GW.Interior.close(); }catch(e){} __step(300); GW.Interior.go(k); __step(300);
          const sc=__mgr.active; if(!sc||!sc.art) return {err:'noscene'}; const L=GW.Interior._lib, sol=sc.art.solids||[], gm=sc.def.geom;
          const inS=(r,x,y,p)=>x>r[0]-p&&x<r[2]+p&&y>r[1]-p&&y<r[3]+p;
          let straight=0, routed=0, edges=0; const worst=[];
          (sc.def.people||[]).forEach(pd=>{ Object.keys(pd.edges||{}).forEach(a=>{ (pd.edges[a]||[]).forEach(b=>{ const A=pd.spots[a], B=pd.spots[b]; if(!A||!B) return; edges++;
            const live=L.liveSolids(sol,A.x,A.y,B.x,B.y); const via0=L.detour(sc.art,gm,A.x,A.y,B.x,B.y);
            const walk=(pts)=>{ let hit=0; for(let i=0;i+1<pts.length;i++){ const p=pts[i],q=pts[i+1],d=Math.hypot(q.x-p.x,q.y-p.y),n=Math.max(1,Math.ceil(d/0.05)); for(let j=0;j<=n;j++){ const x=p.x+(q.x-p.x)*j/n,y=p.y+(q.y-p.y)*j/n; if(live.some(r=>inS(r,x,y,0.02))){hit++;} } } return hit; };
            const s0=walk([A,B]); const via=L.detour(sc.art,gm,A.x,A.y,B.x,B.y); const s1=walk([A].concat(via,[B]));
            if(s0) straight++; if(s1){ routed++; worst.push(pd.name.split(' ')[0]+':'+a+'>'+b); } }); }); });
          return {n:sol.length, edges, straight, routed, worst:worst.slice(0,4), err:window.__ierr}; }""",k)
        res[k]=r
    import json
    unm=[k for k,v in res.items() if v.get('n')==0]
    print('rooms',len(res),'unmapped (no furniture found):',len(unm)); print(' ',unm)
    cr=sorted([(v['straight'],k) for k,v in res.items() if v.get('straight')],reverse=True)
    print('rooms whose routes crossed furniture before (straight lines):',len(cr)); print(' ',cr[:40])
    rr=[(k,v['routed'],v['worst']) for k,v in res.items() if v.get('routed')]
    print('still crossing after detours:',len(rr)); print(' ',rr[:30])
    json.dump(res,open(OUT+'/roomcheck.json','w'))
    print('errs',errs[:3]); b.close()
