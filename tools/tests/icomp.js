window.__comp=function(mark){
  const sc=__mgr.active, T=sc.textures;
  const list=__objs.slice(mark).filter(o=>!o.dead&&o.visible&&o.alpha>0.02&&(o.type==='image'||o.type==='sprite')&&typeof o.key==='string'&&(o.key.indexOf('gwi-')===0||(window.__mgr.active.people||[]).some(v=>v.sp===o))&&o.key&&T.exists(o.key));
  list.sort((a,b)=>a.depth-b.depth);
  const c=document.createElement('canvas'); c.width=640; c.height=520; const g=c.getContext('2d'); g.fillStyle='#202028'; g.fillRect(0,0,640,520); g.imageSmoothingEnabled=false;
  let minx=1e9,miny=1e9; list.forEach(o=>{if(o.depth<1){minx=Math.min(minx,o.x);miny=Math.min(miny,o.y);}}); if(minx>1e8){minx=0;miny=0;}
  list.forEach(o=>{const t=T.get(o.key), img=t.getSourceImage(), f=o.frame!=null&&t.has(String(o.frame))?t.get(String(o.frame)):{cutX:0,cutY:0,cutWidth:img.width,cutHeight:img.height};
    const w=f.cutWidth*(o.scaleX||1), h=f.cutHeight*(o.scaleY||1);
    g.save(); g.globalAlpha=Math.min(1,o.alpha); g.translate(o.x-minx+10,o.y-miny+10); if(o.angle) g.rotate(o.angle*Math.PI/180);
    g.scale(o.flipX?-1:1,o.flipY?-1:1);
    const ox=(o.ox==null?0.5:o.ox)*w, oy=(o.oy==null?0.5:o.oy)*h;
    g.drawImage(img,f.cutX,f.cutY,f.cutWidth,f.cutHeight,o.flipX?-(w-ox):-ox,o.flipY?-(h-oy):-oy,w,h); g.restore();});
  window.__cdbg=JSON.stringify({n:list.length,minx,miny,s:list.slice(0,5).map(o=>[o.key,o.x,o.y,o.ox,o.depth,o.alpha])}); return c.toDataURL();
};
