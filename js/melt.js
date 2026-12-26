// Text that melts away before the journey to another scene, and melts back in once the next scene is there.
// Soft uneven patches eat through the words, and where they meet the letters flow. m goes from 0 (old) to 1 (new).
window.Melt=(()=>{
const box=document.createElement('canvas'),M={on:false};box.id='melt';box.setAttribute('aria-hidden','true');
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return M;
const g=box.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});if(!g)return M;
const VS=`#version 300 es
uniform vec4 Q;uniform vec2 view;out vec2 P,c;void main(){c=vec2(gl_VertexID&1,gl_VertexID>>1);P=Q.xy+c*Q.zw;gl_Position=view.x>0.?vec4(P.x/view.x*2.-1.,1.-P.y/view.y*2.,0,1):vec4(c*2.-1.,0,1);}`;
// 1: both texts, mixed patch by patch
const FIELD=`#version 300 es
precision highp float;in vec2 P,c;out vec4 O;uniform sampler2D T,F;uniform vec4 BA,BB;uniform float em,m,goo,high,seed;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+seed)*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
vec4 tx(sampler2D s,vec4 b,vec2 q){vec2 u=(q-b.xy)/b.zw,k=step(vec2(0.),u)*step(u,vec2(1.));return texture(s,u)*k.x*k.y;}
void main(){float f=clamp((fb(P/high*4.6)-.18)/.64,0.,1.),k=smoothstep(-.30,.30,m*1.60-.30-f);vec2 e=P/em;
  vec2 w=em*goo*.62*(vec2(n(e*1.7+vec2(0.,m*1.3))*.7+n(e*4.1)*.3,n(e*1.7+vec2(9.,m*1.3))*.7+n(e*4.1+5.)*.3)-.5);
  O=tx(T,BA,P+w*k*1.6-vec2(0.,em*.30*k*goo))*(1.-k)+tx(F,BB,P-w*(1.-k)*1.6+vec2(0.,em*.22*(1.-k)*goo))*k;}`;
// 2: a soft blur lets neighbouring letters flow together
const BLUR=`#version 300 es
precision highp float;in vec2 P,c;out vec4 O;uniform sampler2D T;uniform vec2 step_,area,cell;void main(){vec4 a=vec4(0.);float w=0.;for(float i=-7.;i<=7.;i++){float k=exp(-i*i/18.);a+=texture(T,clamp(c+step_*i,cell,1.-cell)*area)*k;w+=k;}O=a/w;}`;
// 3: the edge is drawn sharp again, in the text's own colour
const LOOK=`#version 300 es
precision highp float;in vec2 P,c;out vec4 O;uniform sampler2D T;uniform vec2 area,cell;uniform float goo;
void main(){vec4 v=texture(T,clamp(c,cell,1.-cell)*area);float a=mix(v.a,smoothstep(.06,.74,v.a),smoothstep(0.,.25,goo));O=vec4(v.rgb/max(v.a,.001)*a,a);}`;
let PF,PB,PL,fa,fb,none,FW=0,FH=0;const names=['Q','view','BA','BB','em','m','goo','high','seed','area','cell','step_','T','F'];
const soft=t=>{for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);return t};
function make(){const sh=(k,s)=>{const x=g.createShader(k);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x};
  const pr=f=>{const q=g.createProgram();g.attachShader(q,sh(g.VERTEX_SHADER,VS));g.attachShader(q,sh(g.FRAGMENT_SHADER,f));g.linkProgram(q);if(!g.getProgramParameter(q,g.LINK_STATUS))throw Error(g.getProgramInfoLog(q));const u={};for(const n of names)u[n]=g.getUniformLocation(q,n);return{q,u}};
  PF=pr(FIELD);PB=pr(BLUR);PL=pr(LOOK);g.bindVertexArray(g.createVertexArray());g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);none=g.createTexture();g.bindTexture(g.TEXTURE_2D,none);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));soft()}
const layer=()=>{const t=g.createTexture(),f=g.createFramebuffer();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,FW,FH,0,g.RGBA,g.UNSIGNED_BYTE,null);soft();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f}};
try{make()}catch(e){console.warn(e);return M}
M.on=true;document.body.classList.add('melts');document.querySelector('.lbox').before(box);
let W=0,H=0,R=1;const fit=()=>{W=innerWidth;H=innerHeight;R=Math.min(devicePixelRatio||1,W>1000?1.5:2,2200/W);const w=Math.round(W*R),h=Math.round(H*R);if(box.width!==w||box.height!==h){box.width=w;box.height=h}};
// ---- words on the page as pictures
const size=e=>parseFloat(getComputedStyle(e).fontSize);
const pen=document.createElement('canvas').getContext('2d'),spaced='letterSpacing'in pen,joined=/[\u0600-\u06ff\u0900-\u0dff]/;
const cuts=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
function shoot(els,ox,oy){
  const L=[],r=document.createRange(),walks=els.map(e=>document.createTreeWalker(e,NodeFilter.SHOW_TEXT));let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  const put=(t,a,b,cs)=>{r.setStart(t,a);r.setEnd(t,b);const q=r.getClientRects();if(!q.length)return true;if(q.length>1&&b-a>1)return false;const c=q[0],x=c.left-ox,y=c.top-oy;if(y>H||y+c.height<0||!c.width)return true;L.push([t.data.slice(a,b),x,y,c.width,c.height,cs]);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+c.width);y1=Math.max(y1,y+c.height);return true};
  for(const walk of walks)for(let t;t=walk.nextNode();){const cs=getComputedStyle(t.parentElement);for(const m of t.data.matchAll(/\S+/g)){const a=m.index,b=a+m[0].length,plain_=cs.letterSpacing==='normal'||spaced||joined.test(m[0]);if(plain_&&put(t,a,b,cs))continue;
      if(cuts)for(const s of cuts.segment(m[0]))put(t,a+s.index,a+s.index+s.segment.length,cs);else{let i=a;for(const ch of m[0]){put(t,i,i+ch.length,cs);i+=ch.length}}}}
  if(!L.length)return null;const em=Math.max(...els.map(size)),pad=em*.6;x0=Math.floor(x0-pad);y0=Math.floor(y0-pad);const w=Math.ceil(x1+pad-x0),h=Math.ceil(y1+pad-y0);
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*R));c.height=Math.max(1,Math.round(h*R));const k=c.getContext('2d');k.scale(c.width/w,c.height/h);k.textBaseline='alphabetic';let was;
  for(const[s,x,y,cw,ch,cs]of L){if(was!==cs){was=cs;k.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;k.fillStyle=cs.color;if(spaced)k.letterSpacing=cs.letterSpacing==='normal'?'0px':cs.letterSpacing}
    const m=k.measureText(s),up=m.fontBoundingBoxAscent||em*.8,dn=m.fontBoundingBoxDescent||em*.2;k.fillText(s,x-x0,y-y0+(ch-up-dn)/2+up)}
  const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);
  for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);
  return{t,b:[x0,y0,w,h],em}}
// large and small text are melted apart, since they need a different softness
const sheet=(els,ox=0,oy=0)=>{const on=els.filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.bottom>0&&r.top<H}),big=on.filter(e=>size(e)>=28),small=on.filter(e=>size(e)<28);return{big:big.length?shoot(big,ox,oy):null,small:small.length?shoot(small,ox,oy):null}};
const drop=S=>{for(const q of[S?.big,S?.small])if(q)g.deleteTexture(q.t)};
const words=el=>[...el.children].filter(x=>!x.matches('.acts,#rlink')&&x.textContent.trim());
const saved=new Map();let clock=0;
// draws a scene's words again only when something about them changed
function sheetOf(el){const k=W+'x'+H+'x'+R+words(el).map(e=>e.textContent).join('|');let s=saved.get(el);if(!s||s.k!==k){if(s)drop(s.S);const root=el.closest('#shot')?.getBoundingClientRect(),was=el.style.transform;el.style.transform='none';s={k,S:sheet(words(el),root?.left||0,root?.top||0)};el.style.transform=was;saved.set(el,s);
    if(saved.size>5)for(const[e,x]of[...saved].sort((a,b)=>a[1].n-b[1].n).slice(0,saved.size-5))if(e!==el&&e!==at.a&&e!==at.b){drop(x.S);saved.delete(e)}}s.n=++clock;return s.S}
// the real words are hidden while their picture stands in for them
const hidden=new Set();
const OUT=[.015,.13],IN=[.87,.985],part=(k,[a,b])=>Math.max(0,Math.min(1,(k-a)/(b-a))); // nothing is written on screen between these two
function show(){const want=new Set();if(at.a&&at.m>OUT[0])want.add(at.a);if(at.b&&at.b!==at.a&&at.m>0&&at.m<IN[1])want.add(at.b);if(job)want.add(job.el);if(at.m>=IN[1]&&at.b)want.delete(at.b);if(job)want.add(job.el);
  for(const el of new Set([...hidden,...want])){const on=want.has(el);if(on&&hidden.has(el))continue;for(const e of words(el)){e.style.transition='none';e.style.opacity=on?'0':''}on?hidden.add(el):hidden.delete(el)}}
let at={a:null,b:null,m:0},job=null,run=0,prev=0;const wake=()=>{if(!run){prev=0;run=requestAnimationFrame(tick)}},more=()=>{if(!run)run=requestAnimationFrame(tick)};
function paint(A,B,m){
  if(!A&&!B)return;const E=Math.max(A?.em||0,B?.em||0),q=[A,B].filter(Boolean).map(x=>x.b),x0=Math.max(0,Math.floor(Math.min(...q.map(b=>b[0])))),y0=Math.max(0,Math.floor(Math.min(...q.map(b=>b[1]))-E*.2)),x1=Math.min(W,Math.ceil(Math.max(...q.map(b=>b[0]+b[2])))),y1=Math.min(H,Math.ceil(Math.max(...q.map(b=>b[1]+b[3]))+E*.4)),w=x1-x0,h=y1-y0;if(w<=0||h<=0)return;
  const fw=Math.round(w*R),fh=Math.round(h*R),goo=Math.pow(Math.sin(Math.PI*m),.8);
  if(FW<fw||FH<fh){for(const l of[fa,fb])if(l){g.deleteTexture(l.t);g.deleteFramebuffer(l.f)}FW=Math.max(FW,fw);FH=Math.max(FH,fh);fa=layer();fb=layer()}
  const area=[fw/FW,fh/FH],bind=(n,t)=>{g.activeTexture(g.TEXTURE0+n);g.bindTexture(g.TEXTURE_2D,t)},quad=()=>g.drawArrays(g.TRIANGLE_STRIP,0,4),off=[-1e5,-1e5,1,1];
  g.disable(g.BLEND);g.viewport(0,0,fw,fh);g.useProgram(PF.q);let u=PF.u;g.uniform2f(u.view,0,0);g.uniform4f(u.Q,x0,y0,w,h);g.uniform4f(u.BA,...(A?.b||off));g.uniform4f(u.BB,...(B?.b||off));g.uniform1f(u.em,E);g.uniform1f(u.m,m);g.uniform1f(u.goo,goo);g.uniform1f(u.high,Math.min(H,900));g.uniform1f(u.seed,3);g.uniform1i(u.T,0);g.uniform1i(u.F,1);bind(1,B?.t||none);bind(0,A?.t||none);g.bindFramebuffer(g.FRAMEBUFFER,fa.f);quad();
  const rad=Math.max(.0001,E*(E>30?.038:.045)*goo*R/3);g.useProgram(PB.q);u=PB.u;g.uniform2f(u.view,0,0);g.uniform4f(u.Q,0,0,1,1);g.uniform2f(u.area,...area);g.uniform2f(u.cell,.5/fw,.5/fh);g.uniform1i(u.T,0);
  bind(0,fa.t);g.bindFramebuffer(g.FRAMEBUFFER,fb.f);g.uniform2f(u.step_,rad/fw,0);quad();bind(0,fb.t);g.bindFramebuffer(g.FRAMEBUFFER,fa.f);g.uniform2f(u.step_,0,rad/fh);quad();
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,box.width,box.height);g.enable(g.BLEND);g.useProgram(PL.q);u=PL.u;g.uniform2f(u.view,W,H);g.uniform4f(u.Q,x0,y0,w,h);g.uniform2f(u.area,...area);g.uniform2f(u.cell,.5/fw,.5/fh);g.uniform1f(u.goo,goo);g.uniform1i(u.T,0);bind(0,fa.t);quad()}
function tick(t){run=0;const dt=prev?Math.min(.1,(t-prev)/1000):0;prev=t;let pair=null;
  if(job){job.t+=dt;if(job.begin&&job.t>=job.back){job.begin();job.begin=null}if(job.t>=job.back+job.s||!job.A&&job.t<0){const d=job.done;end();d?.()}else{const u=Math.max(0,(job.t-job.back)/job.s);if(job.t<job.out&&job.A)pair=[job.A,null,job.t/job.out];else if(u>0)pair=[null,sheetOf(job.el),u];more()}}
  if(!job&&at.a){const o=part(at.m,OUT),n=part(at.m,IN);if(at.m<.5&&o>0&&o<1)pair=[sheetOf(at.a),null,o];else if(at.m>.5&&n>0&&n<1)pair=[null,sheetOf(at.b),n]}
  show();draw(pair)}
function draw(pair){box.style.visibility=pair?'visible':'hidden';if(!pair)return;g.viewport(0,0,box.width,box.height);g.bindFramebuffer(g.FRAMEBUFFER,null);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
  const[A,B,m]=pair;paint(A?.small,B?.small,m);paint(A?.big,B?.big,m)}
const end=()=>{job?.begin?.();if(job?.own)drop(job.A);job=null};
// scrolling holds the melt between two scenes
M.between=(a,b,m)=>{if(a===at.a&&b===at.b&&m===at.m)return;at={a,b,m};if(!run)wake()};
// takes a picture of the words now on screen, before the page moves on
M.take=els=>{fit();if(job){if(job.t<job.out&&job.A){job.own=false;return job.A}if(job.t<job.back+job.s*.6)return null;return sheet(words(job.el))}const S=els.length?sheet(els):null;if(S)draw([S,null,0]);return S};
// melts that picture away now, and another block's words in after `back` seconds
M.into=(A,el,back=1.5,s=.8,done,begin)=>{fit();if(job)job.begin=null;end();job={A,own:!!A,el,out:.34,back,s,t:0,done,begin};show();wake()};
M.finish=()=>{if(job){const d=job.done;end();d?.();show();wake()}};M.busy=()=>!!job;
M.words=words;M.clear=()=>{for(const s of saved.values())drop(s.S);saved.clear();wake()};
addEventListener('resize',()=>{fit();M.clear()});document.fonts?.addEventListener?.('loadingdone',M.clear);
box.addEventListener('webglcontextlost',()=>{M.on=false;job=null;at={a:null,b:null,m:0};show();document.body.classList.remove('melts');box.remove()});
fit();box.style.visibility='hidden';return M})();
