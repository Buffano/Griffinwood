# v52: every IA.vox drawing in the game, new caster against the old one (tools/tests/vox_old.js), pixel by pixel. Rooms and maps.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import HERE, REPO
import mimetypes
from playwright.sync_api import sync_playwright
OLD=open(HERE+'/vox_old.js').read()
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page()
    def route(r):
        u=r.request.url
        if 'phaser' in u: return r.fulfill(body=open(HERE+'/loose3.js').read(),content_type='application/javascript')
        path=u.split('x.test/')[1].split('?')[0] or 'index.html'
        try: body=open(REPO+'/'+path,'rb').read()
        except FileNotFoundError: return r.fulfill(status=404,body='')
        if path=='js/island-art.js': body+=OLD.encode()
        r.fulfill(body=body,content_type=mimetypes.guess_type(path)[0])
    pg.route('**/*',route); pg.goto('http://x.test/'); pg.wait_for_function('window.__ready',timeout=300000); E=pg.evaluate; E('()=>__step(500)')
    E("""()=>{ ['island','rim','pirate','cay','north','forest','orchard','road'].forEach(k=>GW.LazyIsles.ensure(k)); try{GW.Hold.admit('x');GW.Hold.openDeeps();GW.Hold.openSummit();GW.CrownInvite.invite();GW.CrownInvite.admit();}catch(e){}
      ['Road','Flats','Mesa','Canal','OldQ','Heights','Crown','Sunken','Mossback','Bellmeadow','Corkscrew','GateHall','Deeps','Star','Crossways','Glowcap','OldStreets','Founders','MillLane','Emberdown','Windsteps','HighSteps','Aerie','Embermarch', 'Lanternfall', 'HighPools', 'LongTable', 'TallGarden'].forEach(k=>{GW.RoadTrip.busy=false; try{GW[k].enter({fade:false});__step(300);GW[k].leave({fade:false});}catch(e){console.log(k+e)} });
      GW.Interior.rooms().forEach(k=>{ try{ if(GW.Interior.isOpen()){GW.Interior.close();__step(1200);} GW.Interior.go(k); __step(300);}catch(e){} }); }""")
    r=E("()=>__voxCmp"); print('drawings',r['n'],'different',r['bad'][:12],'glow empty',r['glow'],'| old ms',round(r['old']),'new ms',round(r['new'])); b.close(); sys.exit(1 if r['bad'] else 0)
