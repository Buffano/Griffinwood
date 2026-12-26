# v52: maps are put away and rebuilt. (1) memory stays level however many you visit; (2) a rebuilt map has the same pictures and tap areas as
#   it had the first time; (3) nothing on the screen is left wearing a picture that has gone; (4) tapping everything after a rebuild gives no errors.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import HERE, REPO
import mimetypes
from playwright.sync_api import sync_playwright
MAPS=['Flats','Mesa','Canal','OldQ','Heights','Crown','Sunken','Mossback','Bellmeadow','Corkscrew','GateHall','Deeps','Star','Crossways','Glowcap','OldStreets','Founders','MillLane','Emberdown','Windsteps','HighSteps','Aerie','Embermarch', 'Lanternfall', 'HighPools', 'LongTable', 'TallGarden']
INIT="""(()=>{ window.__cvs=[]; const o=document.createElement; document.createElement=function(t){const e=o.apply(document,arguments); if(String(t).toLowerCase()==='canvas') __cvs.push(new WeakRef(e)); return e;};
 window.__live=()=>{ let px=0; __cvs.forEach(w=>{const c=w.deref(); if(c) px+=c.width*c.height;}); return Math.round(px/1e5)/10; }; })()"""
FAILED=[]
def ok(n,c,x=''):
    print('ok ' if c else 'XX ',n,x); (None if c else FAILED.append(n))
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]; pg.add_init_script(INIT)
    pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.on('console',lambda m: errs.append(m.text[:220]) if m.type in('error','warning') and 'willRead' not in m.text else None)
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose3.js').read(),content_type='application/javascript')
        path=u.split('x.test/')[1].split('?')[0] or 'index.html'
        try: r.fulfill(body=open(REPO+'/'+path,'rb').read(),content_type=mimetypes.guess_type(path)[0])
        except FileNotFoundError: r.fulfill(status=404,body='')
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=90000); E=pg.evaluate; E('()=>__step(500)')
    cdp=pg.context.new_cdp_session(pg); gc=lambda:[cdp.send('HeapProfiler.collectGarbage') for _ in range(3)]
    E("""()=>{ GW.LazyIsles.ensure('road'); GW.Hold.admit('x');GW.Hold.openDeeps();GW.Hold.openSummit(); try{GW.CrownInvite.invite();GW.CrownInvite.admit();}catch(e){}
      clearTimeout(GW.RoadTrip._tidyT); GW.RoadTrip.tidySoon=function(){};      // the test decides when
      window.__sum=(c)=>{ const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let h=c.width*7+c.height; for(let i=0;i<d.length;i+=3) h=(h*31+d[i])|0; return h; };
      window.__shot=(m)=>{ const S=GW[m]._state(), T=__gwScene.textures, o={}; Object.keys(S.keys).forEach(k=>{ if(!/^rt-/.test(k)&&T.exists(k)) o[k]=__sum(T.get(k).canvas); }); return { pics:o, zones:S.zones.map(z=>z.id).sort().join(','), objs:S.objs.length }; };
      window.__in=(m)=>{ GW.RoadTrip.busy=false; __gwScene.timeOfDay=0.4; GW[m].enter({fade:false}); }; window.__out=(m)=>GW[m].leave({fade:false}); }""")
    gc(); base=E('__live()'); print('village',base,'Mpx')
    first={}; peak=0
    for m in MAPS:
        E("(m)=>__in(m)",m); first[m]=E("(m)=>__shot(m)",m); E("(m)=>{__step(400);__out(m);__step(100);GW.RoadTrip.tidy();__step(100);}",m); gc(); v=E('__live()'); peak=max(peak,v); print('  ',m,v,'kept',E("(M)=>M.filter(m=>GW[m].built())",MAPS))
    ok('never more than two kept once you leave', E("(M)=>M.filter(m=>GW[m].built()).length",MAPS)<=2)
    ok('memory stays level', peak<base+16, f'peak {peak}')
    E("(M)=>{ GW.RoadTrip.KEEP=0; GW.RoadTrip.tidy(); GW.RoadTrip.KEEP=2; }",MAPS); gc(); left=E('__live()'); ok('all put away', left<base+4, left)
    miss=E("""()=>{ const T=__gwScene.textures, bad=[]; (window.__objs||[]).forEach(o=>{ if(o.dead!==true && typeof o.key==='string' && o.type==='image' && !T.exists(o.key)) bad.push(o.key); }); return [...new Set(bad)]; }""")
    ok('nothing left wearing a missing picture', not miss, miss[:10])
    E("()=>{ GW.RoadTrip.hopTo=()=>false; }")          # stay put while everything is tapped
    for m in MAPS:
        E("(M)=>M.concat(['Road']).forEach(k=>{ const S=GW[k]._state(); S.moving=false; if(GW[k].active()) GW[k].leave({fade:false}); })",MAPS); E("()=>{GW.RoadTrip.tidy(); document.querySelectorAll('body > div[role=dialog], #gw-toll, #gw-riddle').forEach(n=>n.remove());}")
        if not E("(m)=>{__in(m); return GW[m].active()}",m): ok('open '+m,False); continue
        s=E("(m)=>__shot(m)",m); f=first[m]
        diff=[k for k in set(s['pics'])|set(f['pics']) if s['pics'].get(k)!=f['pics'].get(k)]
        ok('same again: '+m, not diff and s['zones']==f['zones'] and s['objs']==f['objs'], (diff[:6],f['objs'],s['objs']) if diff or s['zones']!=f['zones'] or s['objs']!=f['objs'] else len(s['pics']))
        E("""(m)=>{ __step(400); GW[m]._zones().slice().forEach(z=>{ if(z.off||!GW[m].active()||/^(exit|door|house|go|sign|gate|up-|down|boat|post)/.test(z.id)) return; try{GW[m]._click((z.x0+z.x1)/2,(z.y0+z.y1)/2);}catch(e){console.error('tap '+m+' '+z.id+' '+e)} __step(150); if(GW.Interior.isOpen()){GW.Interior.close();__step(1200);} }); }""",m); pg.wait_for_timeout(700)
    # the way it really happens: in through a fade, away, put away, and in through a fade again
    E("(M)=>{ M.concat(['Road']).forEach(k=>{ const S=GW[k]._state(); if(!S.moving&&GW[k].active()) GW[k].leave({fade:false}); }); GW.RoadTrip.busy=false; GW.RoadTrip.KEEP=0; GW.RoadTrip.tidy(); }",MAPS); pg.wait_for_timeout(900)
    for m in MAPS:
        r=[]
        for _ in range(2):
            E("(m)=>{ GW.RoadTrip.tidy(); GW[m].enter({from:'east'}); }",m); pg.wait_for_timeout(120)
            for _ in range(30):
                pg.wait_for_timeout(100)
                if E("(m)=>GW[m].active()&&!GW[m]._state().moving",m): break
            r.append(E("(m)=>GW[m].active()",m)); E("(m)=>GW[m].leave({fade:false})",m); E("()=>GW.RoadTrip.tidy()"); r.append(not E("(m)=>GW[m].built()",m))
        ok('in and out twice, with the fade: '+m, all(r), r)
    ok('the sign is put away too', E("()=>document.getElementById('gw-wait').style.display")!='block')
    ok('no errors', not errs, errs[:8]); print('FAILED',FAILED); b.close()
