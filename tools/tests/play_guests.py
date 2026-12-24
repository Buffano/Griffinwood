# v52: the visitors from far away (js/guests.js) and the villagers' chats (js/chats.js), in the real game on the stand-in engine
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import HERE, REPO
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
    info=lambda: E("()=>document.getElementById('info').textContent")
    # ---- a brand new game
    ok('new game: nobody to visit yet', E("()=>GW.Guests.can().length")==0)
    ok('new game: only the old chats', E("()=>GW.Chats.open().join()")=='tulips,koi,tune,frog')
    E("()=>{ GW.Visitors.list=()=>[]; }")
    seen=E("()=>{ let n=0; for(let i=0;i<260;i++){ __step(1000); if(GW.Guests.active()) n++; } return n; }"); ok('new game: nobody comes', seen==0)
    # ---- meeting somebody on their own map is enough
    E("()=>{ GW.LazyIsles.ensure('road'); GW.RoadTrip.busy=false; __gwScene.timeOfDay=0.5; GW.Glowcap.enter({fade:false}); __step(600); const z=GW.Glowcap._zones().find(z=>/morel/.test(z.id)&&!/house|door/.test(z.id)); window.__z=z&&z.id; GW.Glowcap._click((z.x0+z.x1)/2,(z.y0+z.y1)/2); GW.Glowcap.leave({fade:false}); }")
    ok('met on a map', E("()=>GW.Guests.can().join()")=='morel', E("()=>window.__z"))
    # ---- a game that has done everything
    E("""()=>{ localStorage.setItem('griffinwood-finale-v1','seen'); GW.Mystery.CLUES.forEach(c=>GW.Mystery.clue(c.id)); GW.Hold.admit('x'); GW.StarHome.finish(); ['lit','hall','finale','wheel'].forEach(k=>GW.Under.setFlag(k));
      ['feather','named','wind','mizzle','gold','end'].forEach(k=>GW.East.set(k)); localStorage.setItem('griffinwood-boat-v1','Probably Fine'); localStorage.setItem('griffinwood-kite-v1',JSON.stringify({shape:'teapot',a:0,b:2,tail:'bows'})); document.querySelectorAll('body > div').forEach(d=>{ if(/fixed/.test(d.style.position)&&d.id!=='info') d.remove(); }); }""")
    ok('everybody could come', E("()=>GW.Guests.can().length")==6); n=E("()=>GW.Chats.open().length"); ok('all 28 chats open', n==28, n)
    # ---- the six visits
    WHO={'paprika':'Marjorie','tuppence':'Odette','hamm':'Ser Bram','morel':'Brother Ilo','mabel':'Old Hobb','mizzle':'Nell'}
    for id,mate in WHO.items():
        r=E("""(id)=>{ __gwScene.timeOfDay=0.34; __gwScene.dayCount=1; __step(200); if(!GW.Guests.come(id)) return {no:1}; const out={phases:[],cells:{},say:[],acts:[]}; const v0=GW.Guests._v(); let last='';
          for(let i=0;i<2600;i++){ __gwScene.timeOfDay=Math.min(__gwScene.timeOfDay,0.58); __step(50); const v=GW.Guests._v(); if(!v){ out.gone=i*0.05; break; }
            if(v.phase!==last){ last=v.phase; out.phases.push(v.phase); out.cells[v.phase]=[+v.gx.toFixed(1),+v.gy.toFixed(1)]; }
            if(v.phase==='moment'&&!out.tapped){ out.tapped=1; GW.Guests.tap(); out.info=document.getElementById('info').textContent; }
            if(v.phase==='chat'&&v.mate) { out.mate=v.mate.name; out.own=v.lines===v.W.chat; out.chatAt=[+v.gx.toFixed(1),+v.gy.toFixed(1)]; if(v.mate.here()) out.li=v.li; } }
          out.eggs=JSON.parse(localStorage.getItem('griffinwood-eggs-v1')||'[]').filter(e=>/^guest-(wash|sky|pav|sent|umb|cloud)/.test(e)).length; return out; }""",id)
        ok(id+': whole visit', r.get('phases',[])[:5]==['in','moment','over','chat','out'] and 'gone' in r, (r.get('phases'),r.get('gone')))
        ok(id+': talked it all through with '+mate, r.get('li')==5 and r.get('own')==(r.get('mate')==mate), (r.get('mate'),r.get('li'),r.get('chatAt')))
        ok(id+': the small thing is an egg', 'Easter egg' in r.get('info',''), r.get('info','')[:90])
    m=E("()=>GW.Activities.list().map(a=>a.name)"); ok('the six they ask for all live here', all(x in m for x in WHO.values()))
    ok('six eggs', r['eggs']==6, r['eggs']); ok('pictures tidied away', E("()=>['paprika','hamm','mizzle'].every(k=>!__gwScene.textures.exists('guest-'+k+'-idle-0')&&!__gwScene.textures.exists('guest-'+k+'-idle-down0'))"))
    # ---- where they stop: free ground, and in front of nobody's door
    bad=E("""()=>{ const out=[], B=GW.Buildings; Object.entries(GW.Guests.WHO).forEach(([id,W])=>{ const F=GW.Guests.frame(id,'idle','down',0); [['spot',W.spot],['talk',W.talk]].forEach(([n,c])=>{ const i=GW.iso(c[0],c[1]); const box={x0:i.x-F.ax*2,x1:i.x-F.ax*2+F.c.width*2,y0:i.y-F.ay*2,y1:i.y};
        Object.keys(B).forEach(k=>{ const z=B[k]; if(!z||typeof z.hit!=='function') return; let h; try{h=z.hit();}catch(e){return;} if(!h) return; if(box.x1>h.x0+6&&box.x0<h.x1-6&&box.y1>h.y0+6&&box.y0<h.y1-6) out.push([id,n,k]); }); }); }); return out; }""")
    ok('no door covered', not bad, bad)
    # ---- the same picture as at home
    r=E("""()=>{ GW.Hold.admit('x'); const T=__gwScene.textures, out=[]; const px=(c,x,w,h)=>{const o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(c,x||0,0,w,h,0,0,w,h);return Array.from(o.getContext('2d').getImageData(0,0,w,h).data).join();};
      const inn=(m)=>{GW.RoadTrip.busy=false;__gwScene.timeOfDay=0.5;GW[m].enter({fade:false});__step(100);}, ut=(m)=>{GW[m].leave({fade:false});};
      [['paprika','Windsteps','ws-p-paprika'],['mabel','OldQ','vo-p-mabel']].forEach(([id,m,k])=>{ inn(m); const t=T.get(k); let n=0; ['down','up','left','right'].forEach(d=>['idle','walk'].forEach(a=>{ const f=t.get(a+'-'+d+'-1'), g=GW.Guests.frame(id,a,d,1); if(px(t.canvas,f.cutX,26,36)===px(g.c,0,26,36)) n++; })); out.push([id,n===8]); ut(m); });
      [['hamm','GateHall','gh-gh-hamm-'],['morel','Glowcap','gc-morel-'],['mizzle','HighSteps','hs-mizzle-']].forEach(([id,m,k])=>{ inn(m); let n=0; ['idle','walk'].forEach(a=>[0,1].forEach(f=>{ const g=GW.Guests.frame(id,a,'down',f); if(T.exists(k+a+f)&&px(T.get(k+a+f).canvas,0,g.c.width,g.c.height)===px(g.c,0,g.c.width,g.c.height)) n++; })); out.push([id,n===4]); ut(m); });
      return out; }""")
    for id,s in r: ok(id+' looks the same as on her or his own map', s)
    r=E("""()=>{ GW.Crossways.enter({fade:false}); __step(300); GW.Interior.go('under-teaburrow'); __step(600); const v=(__mgr.active.people||[]).find(v=>v.pd.name==='Tuppence Delve'); const c=v&&v.pd.look&&v.pd.look.custom; if(!c) return 'no look'; const a=c('idle','down',0), g=GW.Guests.frame('tuppence','idle','down',0); const px=(q)=>Array.from(q.getContext('2d').getImageData(0,0,q.width,q.height).data).join(); const s=a.c.width===g.c.width&&px(a.c)===px(g.c); GW.Interior.close(); __step(1200); GW.Crossways.leave({fade:false}); return s; }""")
    ok('tuppence looks the same as in her own room', r is True, r)
    # ---- never in two places
    r=E("""()=>{ __gwScene.dayCount=3; __gwScene.timeOfDay=0.34; GW.Guests.come('hamm'); __step(3000); const a=GW.Guests.active(); GW.RoadTrip.busy=false; GW.GateHall.enter({fade:false}); __step(100); const b=GW.Guests.active(), c=GW.GateHall.list().some(p=>/Hamm/.test(p.name)); __step(2000); const d=GW.Guests.active(); GW.GateHall.leave({fade:false}); __step(100); return [a,b,c,d]; }""")
    ok('leave the village and the visit is over', r==[True,False,True,False], r)
    r=E("""()=>{ const per={}, order=[]; let two=0, last=null; __gwScene.dayCount=4; __gwScene.timeOfDay=0.95; for(let i=0;i<14*120;i++){ __step(1000); const l=GW.Guests.list(); if(l.length){ const id=l[0].id, d=__gwScene.dayCount; per[d]=per[d]||{}; per[d][id]=1; if(id!==last){ order.push(id); last=id; } if(l.length>1||GW.Visitors.list().length) two++; if(__gwScene.timeOfDay>0.95||__gwScene.timeOfDay<0.25) two+=100; } else last=null; } return [per,order,two]; }""")
    ok('two weeks: one guest every other day, taking turns, home by night', len(r[1])>=6 and len(set(r[1][:6]))==6 and r[2]==0 and all(len(x)==1 for x in r[0].values()), r[1])
    # ---- the chats
    r=E("""()=>{ GW.Chats.reset(); const A=['witch','scholar','gardener','keeper','child','bard','baker','knight','apprentice','fisher'], got={}, bad=[]; for(let i=0;i<6000;i++){ const a=A[i%10], b=A[(i*7+3+(i/10|0))%10]; if(a===b) continue; const c=GW.Chats.pick(a,b); if(!c){bad.push('none');continue;} got[c.id]=1; const L=GW.Chats.LIST.find(q=>q.id===c.id); if(L.who[0]&&(c.first?b:a)!==L.who[0]) bad.push(c.id); if(c.lines.some(l=>typeof l!=='string'||!l||l==='...'&&c.id!=='x'||l.length>95)) bad.push(c.id+' line'); } return [Object.keys(got).length,[...new Set(bad)],GW.Chats.news().length]; }""")
    ok('every chat turns up, said by the right people', r[0]==28 and not r[1] and r[2]==0, r)
    r=E("""()=>{ GW.Chats.reset(); const ids={}, un=GW.Activities; __gwScene.dayCount=1; let over=0; for(let i=0;i<4*120*4;i++){ __step(250); un.chats().forEach(c=>{ if(c.id) ids[c.id]=1; }); } return Object.keys(ids); }""")
    ok('villagers really have them', len(r)>=4, r)
    ok('no errors', not errs, errs[:6]); print('FAILED',FAILED); b.close()
