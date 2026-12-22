// minimal canvas-backed scene, enough to install and render GW.North / GW.Forest
window.Phaser={BlendModes:{ADD:1},Textures:{FilterMode:{NEAREST:0}}};
window.mkScene=function(){
  const T={}, list=[], handlers={};
  const textures={exists:k=>!!T[k],addCanvas:(k,c)=>{T[k]={c,frames:{},setFilter(){},has(n){return !!this.frames[n]},add(n,s,x,y,w,h){this.frames[n]={x,y,w,h}}}},get:k=>T[k]};
  function obj(o){const base={x:0,y:0,ox:.5,oy:.5,sx:1,sy:1,depth:0,alpha:1,visible:true,blend:0,flip:false,angle:0,dw:null,dh:null};const O=Object.assign(base,o);
    const chain=(f)=>function(...a){f.apply(O,a);return O;};
    Object.assign(O,{setOrigin:chain(function(a,b){this.ox=a;this.oy=b==null?a:b}),setScale:chain(function(a,b){this.sx=a;this.sy=b==null?a:b;this.dw=null}),setDepth:chain(function(d){this.depth=d}),setAlpha:chain(function(a){this.alpha=a}),setVisible:chain(function(v){this.visible=v}),setBlendMode:chain(function(b){this.blend=b}),setDisplaySize:chain(function(w,h){this.dw=w;this.dh=h}),setFlipX:chain(function(f){this.flip=f}),setPosition:chain(function(x,y){this.x=x;this.y=y}),setAngle:chain(function(a){this.angle=a}),setRotation:chain(function(r){this.angle=r*180/Math.PI}),setFlipY:chain(function(f){this.flipy=f}),setTint:chain(function(){}),clearTint:chain(function(){}),setTexture:chain(function(k){this.key=k}),setFrame:chain(function(f){this.frame=f}),destroy(){const i=list.indexOf(O);if(i>=0)list.splice(i,1)},clear:chain(function(){}),lineStyle:chain(function(){}),beginPath:chain(function(){}),moveTo:chain(function(){}),lineTo:chain(function(){}),strokePath:chain(function(){}),lineBetween:chain(function(){}),fillStyle:chain(function(){}),fillRect:chain(function(){}),fillCircle:chain(function(){}),fillEllipse:chain(function(){})});
    list.push(O);return O;}
  const cam={scrollX:0,scrollY:0,cx:0,cy:0,setBounds(){},centerOn(x,y){this.cx=x;this.cy=y},getBounds(){return null},getWorldPoint(x,y){return{x,y}}};
  const scene={textures,timeOfDay:.3,cameras:{main:cam},game:{canvas:{style:{}}},input:{on:(e,f)=>{handlers[e]=f}},
    add:{image:(x,y,key,frame)=>obj({x,y,key,frame}),text:(x,y,text)=>obj({x,y,text}),graphics:()=>obj({gfx:true})}};
  scene.render=function(cv,view,night){const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.fillStyle='#000';g.fillRect(0,0,cv.width,cv.height);const k=cv.width/view.w;
    const draw=(o)=>{const t=T[o.key];if(!t)return;const f=o.frame&&t.frames[o.frame]||{x:0,y:0,w:t.c.width,h:t.c.height};const w=o.dw!=null?o.dw:f.w*o.sx,h=o.dh!=null?o.dh:f.h*o.sy;g.save();g.globalAlpha=Math.max(0,Math.min(1,o.alpha));g.globalCompositeOperation=o.blend?'lighter':'source-over';g.setTransform(k,0,0,k,-view.x*k,-view.y*k);g.translate(o.x,o.y);g.rotate(o.angle*Math.PI/180);if(o.flip)g.scale(-1,1);const ox=o.flip?1-o.ox:o.ox;g.drawImage(t.c,f.x,f.y,f.w,f.h,-w*ox,-h*o.oy,w,h);g.restore();};
    const vis=list.filter(o=>o.visible&&o.alpha>0).map((o,i)=>[o,i]).sort((a,b)=>a[0].depth-b[0].depth||a[1]-b[1]).map(a=>a[0]);
    vis.filter(o=>o.depth<650000).forEach(draw);
    if(night){g.save();g.globalCompositeOperation='multiply';g.fillStyle='#5560a8';g.fillRect(0,0,cv.width,cv.height);g.restore();}
    vis.filter(o=>o.depth>=650000&&!o.text).forEach(draw);
  };
  return scene;
};
