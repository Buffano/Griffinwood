from _paths import HERE, REPO, OUT
import mimetypes, time
from playwright.sync_api import sync_playwright
R=REPO
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.on("console",lambda m: errs.append(m.type[:4]+" "+m.text[:220]) if m.type in ("error","warning") and "willRead" not in m.text else None)
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose3.js').read(),content_type='application/javascript')
        path=u.split('x.test/')[1].split('?')[0] or 'index.html'
        try: r.fulfill(body=open(R+'/'+path,'rb').read(),content_type=mimetypes.guess_type(path)[0])
        except FileNotFoundError: r.fulfill(status=404,body='')
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=90000)
    E=pg.evaluate
    E("()=>{window.__eg=[]; const sc0=__gwScene; const ce=sc0.collectEgg.bind(sc0); sc0.collectEgg=(id)=>{__eg.push(id); return ce(id);}; __step(500); __gwScene.timeOfDay=0.4;}")
    import json
    E("()=>{ ['pirate','north','forest','orchard','road','cay'].forEach(k=>{ try{ GW.LazyIsles.ensure(k); }catch(e){ console.error('ensure '+k+' '+e); } }); __step(800); }")
    print('after load errs', errs[:6]); errs.clear()
    MAPS=['Island','Rim','Pirate','Cay','North','Forest','Garden','Orchard','Road','Flats','Mesa','Canal','OldQ','Heights','Crown','Sunken','Mossback','Bellmeadow','Corkscrew','GateHall','Deeps','Star','Crossways','Glowcap','OldStreets','Founders','MillLane','Emberdown','Windsteps','HighSteps','Aerie','Embermarch', 'Lanternfall', 'HighPools', 'LongTable', 'TallGarden']
    E("()=>{ GW.Hold.admit('sweep'); GW.Hold.openDeeps(); GW.Hold.openSummit(); try{ GW.CrownInvite.invite(); GW.CrownInvite.admit(); }catch(e){} }")
    E("""()=>{ window.__home=()=>{ try{ if(GW.Interior.isOpen()) GW.Interior.close(); }catch(e){} ['Island','Rim','Pirate','Cay','North','Forest','Garden','Orchard','Road','Flats','Mesa','Canal','OldQ','Heights','Crown','Sunken','Mossback','Bellmeadow','Corkscrew','GateHall','Deeps','Star','Crossways','Glowcap','OldStreets','Founders','MillLane','Emberdown','Windsteps','HighSteps','Aerie','Embermarch', 'Lanternfall', 'HighPools', 'LongTable', 'TallGarden'].forEach(k=>{ const M=GW[k]; try{ if(M&&M.active&&M.active()) M.leave({fade:false}); }catch(e){ console.error('leave '+k+' '+e); } }); __step(400); }; }""")
    report={}
    for m in MAPS:
        time.sleep(2.6); E("()=>__step(300)")
        r=E("""(m)=>{ __home(); const M=GW[m]; if(!M||!M.enter) return 'NOMOD'; GW.RoadTrip.busy=false; let ok=false; try{ M.enter({fade:false}); ok=true; }catch(e){ return 'enter threw '+e; } __step(1500); const a=M.active? M.active(): 'noactive'; if(a!==true){ const act=['Island','Rim','Pirate','Cay','North','Forest','Garden','Orchard','Road','Flats','Mesa','Canal','OldQ','Heights','Crown','Sunken','Mossback','Bellmeadow','Corkscrew','GateHall','Deeps','Star','Crossways','Glowcap','OldStreets','Founders','MillLane','Emberdown','Windsteps','HighSteps','Aerie','Embermarch', 'Lanternfall', 'HighPools', 'LongTable', 'TallGarden'].filter(k=>GW[k]&&GW[k].active&&GW[k].active()); return 'inactive; others='+act.join(',')+' busy='+GW.RoadTrip.busy+' ready='+(M.ready&&M.ready()); } return a; }""", m)
        if r is not True: report[m]={'enter':r}; print(m,'ENTER',r); continue
        res={'zones':0,'taps':0,'left':[], 'ppl':[]}
        for t in [0.3,0.55,0.78,0.95]:
            E("(t)=>{__gwScene.timeOfDay=t; __step(1500)}", t)
            res['ppl'].append(E("(m)=>{const M=GW[m]; try{ return M.list? M.list().length : (M.people? M.people().length : -1);}catch(e){ return 'list threw '+e; }}", m))
        zones=E("(m)=>{const M=GW[m]; return M._zones? M._zones().map(z=>z.id): []}", m); res['zones']=len(zones)
        for zid in zones:
            out=E("""([m,zid])=>{ const M=GW[m]; if(!(M.active&&M.active())){ GW.RoadTrip.busy=false; try{ __home(); M.enter({fade:false}); }catch(e){} __step(300);} const z=M._zones().find(q=>q.id===zid); if(!z||z.off) return 'skip'; try{ M._click((z.x0+z.x1)/2,(z.y0+z.y1)/2); }catch(e){ console.error('click '+m+'/'+zid+' threw '+e); } __step(700); const still=M.active&&M.active(); let room=null; try{ room=GW.Interior.current(); if(GW.Interior.isOpen()){ GW.Interior.close(); __step(1200);} }catch(e){} const tc=document.getElementById('gw-toll')||document.getElementById('gw-riddle'); if(tc) tc.remove(); return still? (room?'room:'+room:'ok') : 'left'; }""", [m,zid])
            if out!='skip': res['taps']+=1
            if out=='left':
                res['left'].append(zid); time.sleep(2.6); E("()=>__step(300)")
            import time as _t; _t.sleep(0.05)
        for sea in range(4): E("()=>{ try{GW.Season.cycle();}catch(e){ console.error('season '+e); } __step(600); }")
        res['errs']=[e for e in errs]; errs.clear()
        res['ierr']=E("()=>{const x=window.__ierr; window.__ierr=null; return x}")
        report[m]=res
        print(m, json.dumps({k:v for k,v in res.items() if k!='left'})[:600], 'left via', res['left'][:8])
    E("()=>__home()")
    # every room
    rr=E("""()=>{ const out=[]; __gwScene.timeOfDay=0.5; GW.Interior.rooms().forEach(k=>{ try{ __gwScene.timeOfDay=0.5; if(GW.Interior.isOpen()) { GW.Interior.close(); __step(1200);} GW.Interior.go(k); __step(900); const sc=__mgr.active; if(!sc||!sc.art){ out.push(k+': NO SCENE'); return; } (sc.art.statics||[]).filter(s=>s.fn&&!s.stop).forEach(s=>{ try{ s.fn(sc); }catch(e){ out.push(k+' static threw '+e); } }); __step(400); if(window.__ierr){ out.push(k+' ierr '+window.__ierr); window.__ierr=null; } GW.Interior.close(); __step(1200); }catch(e){ out.push(k+' threw '+e); } }); return [GW.Interior.rooms().length, out]; }""")
    print('rooms', rr[0], 'problems', rr[1][:20]); print('room errs', errs[:10]); errs.clear()
    try:
        print('journal', E("()=>{ try{ GW.Journal.open(); __step(500); const n=document.querySelectorAll('.gwj-entry').length; GW.Journal.close&&GW.Journal.close(); return n; }catch(e){ return 'threw '+e; } }"))
    except Exception as ex: print('journal X', ex)
    print('final errs', errs[:10]); b.close()
