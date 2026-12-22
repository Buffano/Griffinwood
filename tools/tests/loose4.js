// permissive stand-in: every unknown method is a chainable no-op; enough to run the whole game's logic without drawing
(function(){
  function any(base){ const t=function(){}; const store=Object.assign({},base||{}); let p; p=new Proxy(t,{
    get(_,k){ if(k in store) return store[k]; if(k===Symbol.toPrimitive) return ()=>0; if(k==='then'||typeof k==='symbol') return undefined;
      if(/^(x|y|width|height|depth|alpha|scrollX|scrollY|duration)$/.test(k)) return 0; if(k==='length') return 0;
      if(/^(set|add|clear|play|stop|on|off|once|destroy|fill|line|stroke|begin|close|move|remove|center|fade|ignore|start|pause|resume|kill|delayed|generate|draw|refresh|resize|disable|enable|reset|bring|send|each|iterate|emit|chain)/.test(k)){ return store[k]=function(){return p}; }
      return store[k]=any(); },
    set(_,k,v){store[k]=v;return true}, apply(){return p}, construct(){return p} }); return p; }
  const T={};
  const textures={exists:k=>!!T[k],addCanvas:(k,c)=>(T[k]=tx(c,k)),createCanvas:(k,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=T[k]=tx(c,k);t.context=c.getContext('2d');t.canvas=c;return t},get:k=>T[k]||tx(document.createElement('canvas'),k),remove:k=>{delete T[k]},on(){},once(){}};
  function tx(c,k){const frames={};return{key:k,source:[{image:c,width:c.width,height:c.height}],getSourceImage:()=>c,setFilter(){},refresh(){},context:c.getContext('2d'),canvas:c,add(n,s,x,y,w,h){frames[n]={cutX:x,cutY:y,cutWidth:w,cutHeight:h,width:w,height:h}},has:n=>!!frames[n],get:n=>frames[n]||{cutX:0,cutY:0,cutWidth:c.width,cutHeight:c.height,width:c.width,height:c.height},getFrameNames:()=>Object.keys(frames)}}
  function obj(o){const s=Object.assign({x:0,y:0,visible:true,alpha:1,depth:0,scaleX:1,scaleY:1,width:10,height:10,active:true,dead:false,flipX:false,flipY:false,angle:0,frame:null,ox:0.5,oy:0.5},o);let p;
    Object.assign(s,{setPosition:(x,y)=>{p.x=x;p.y=y==null?x:y;return p},setVisible:v=>{p.visible=v;return p},setAlpha:a=>{p.alpha=a;return p},setDepth:d=>{p.depth=d;return p},setTexture:(k,f)=>{p.key=k;if(f!=null)p.frame=f;return p},setOrigin:(x,y)=>{p.ox=x;p.oy=y==null?x:y;return p},setFlipX:v=>{p.flipX=!!v;return p},setFlipY:v=>{p.flipY=!!v;return p},setAngle:a=>{p.angle=a;return p},setFrame:f=>{p.frame=f;return p},setScale:(a,b)=>{p.scaleX=a;p.scaleY=b==null?a:b;return p},destroy:()=>{p.dead=true}});
    p=any(s);(window.__objs=window.__objs||[]).push(p);return p}
  window.Phaser={AUTO:0,BlendModes:{NORMAL:0,ADD:1,MULTIPLY:2,SCREEN:3},Textures:{FilterMode:{NEAREST:1,LINEAR:0}},Scale:{RESIZE:3,CENTER_BOTH:1},
    Math:{Clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),Distance:{Between:(a,b,c,d)=>Math.hypot(c-a,d-b)},Between:(a,b)=>a+Math.floor(Math.random()*(b-a+1)),FloatBetween:(a,b)=>a+Math.random()*(b-a),Linear:(a,b,t)=>a+(b-a)*t,DegToRad:d=>d*Math.PI/180},
    Geom:{Rectangle:function(x,y,w,h){Object.assign(this,{x,y,width:w,height:h});this.contains=()=>false}}, Scene:function(){},
    Game:function(cfg){const sc=new cfg.scene[0]();
      const cam=any({scrollX:0,scrollY:0,zoom:1,width:1000,height:800,worldView:{x:0,y:0,width:1000,height:800,centerX:500,centerY:400},fadeEffect:null,
        getBounds:()=>({x:-1056,y:-480,width:2432,height:1680}),getWorldPoint:(x,y)=>({x,y}),fadeOut:null,fadeIn:null});
      const add={};['image','sprite','text','rectangle','ellipse','circle','graphics','container','zone','tileSprite','renderTexture'].forEach(n=>add[n]=function(x,y,k,f){return obj({x:x||0,y:y||0,key:k,frame:f,type:n,ox:0.5,oy:0.5})});
      Object.assign(sc,{add:any(add),textures,cameras:{main:cam,add:()=>any()},input:any({pointer1:{isDown:false},pointer2:{isDown:false},activePointer:{isDown:false},on:(ev,fn)=>{(window.__inH=window.__inH||[]).push([ev,fn]);}}),tweens:any(),time:any({now:0}),anims:any({exists:()=>false}),scale:any({width:1000,height:800}),events:any(),game:{canvas:document.createElement('canvas'),scene:null},make:any(),sys:any()});
      const env=()=>({add:any(add),textures,cameras:{main:any({scrollX:0,scrollY:0,zoom:1,width:1000,height:800,worldView:{x:0,y:0,width:1000,height:800},getWorldPoint:(x,y)=>({x,y})}),add:()=>any()},input:any({pointer1:{isDown:false},pointer2:{isDown:false},activePointer:{isDown:false},on:(ev,fn)=>{(window.__inH=window.__inH||[]).push([ev,fn]);}}),tweens:any(),time:any({now:0}),anims:any({exists:()=>false}),scale:any({width:1000,height:800}),events:any(),game:sc.game,make:any(),sys:any()});
      const mgr={keys:{},inst:{},active:null,add(k,C,auto,data){const i=new C(); Object.assign(i,env()); this.keys[k]=C; this.inst[k]=i; if(auto) this.start(k,data); return i;},
        start(k,data){const i=this.inst[k]; if(!i) return; Object.assign(i,env()); try{ i.create(data);}catch(e){console.error('scene create',e&&e.stack)} this.active=i;},
        stop(k){ if(this.inst[k]===this.active) this.active=null; }, bringToTop(){}, getScene(k){return this.inst[k]}, isActive(k){return this.inst[k]===this.active}};
      sc.game.scene=mgr; window.__mgr=mgr;
      let now=0; setTimeout(()=>{sc.create(); window.__step=(ms)=>{for(let i=0;i<ms/50;i++){now+=50;sc.update(now,50); if(window.__mgr&&__mgr.active){ try{__mgr.active.update(now,50);}catch(e){ if(!window.__ierr) window.__ierr=String(e&&e.stack).slice(0,400); } }}}; window.__ready=true},0);
      return any({canvas:sc.game.canvas});}
  };
})();
