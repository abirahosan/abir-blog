/* The moving picture behind the page. Stage.show(a, b, mix) picks the scenes;
   the pointer lights the threads, a press sends a pulse through them. */
{
const box=document.getElementById('stage'),cv=document.getElementById('gl'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const HAS={thread:3,tree:1,tunnel:1,core:1,glass:0,storm:1,planet:0,hole:1,chart:1,door:0,circuit:1,valley:1},
  GAIN={thread:1,tree:.13,tunnel:.45,core:.075,storm:.5,hole:.32,chart:.55,circuit:.8,valley:.3},HUE={circuit:1,chart:1,storm:2},FOG={planet:.12,hole:.6,chart:.5,door:.35,circuit:.35,valley:.6,photo:.18}; // 1 = glowing threads, 2 = branches in front
const Stage=window.Stage={names:Object.keys(HAS),live:false,dim:0,push:0};
let gl,prog,buf,U={},want=['thread','thread',0],tall=false,W=1,H=1,T=0,mx=0,my=0,tx=0,ty=0,dim=0,push=0,surge=0,wave=[.5,.5,9],empty,trailTex;
const store={},tc=document.createElement('canvas');tc.width=96;tc.height=64;const tg=tc.getContext('2d');tg.fillRect(0,0,96,64);
const FS=`precision highp float;varying vec2 v;
uniform sampler2D Pa,Fa,Na,Pb,Fb,Nb,Tr;uniform vec2 m;uniform vec4 ka,kb;uniform vec3 qa,qb;uniform vec3 wv;uniform float t,mx,dim,push,surge,asp,tall,calm,op;uniform vec2 vp;uniform sampler2D Fs,Fg;vec2 V;
vec3 dec(vec3 e){vec3 y=min(pow(e,vec3(2.2)),vec3(.985));return y/(1.-y);}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
// a normal photo, turned back into light so it can be lit like the painted scenes
vec3 photo(vec3 e){vec3 y=min(pow(e,vec3(2.2)),vec3(.97)),a=2.43*y-2.51,b=.59*y-.03;return (-b-sqrt(max(b*b-.56*a*y,0.)))/(2.*a);}
vec2 mir(vec2 p){return abs(mod(p+1.,2.)-1.);}
vec2 turn(vec2 p,float w){vec2 q=(p-vp)*vec2(asp,1.);float c=cos(w),s=sin(w);return vp+mat2(c,s,-s,c)*q/vec2(asp,1.);}
// the picture smeared along the flight path, read from smaller copies so the smear stays smooth
vec3 rush(sampler2D P,vec3 o,float zoom,float B,float w){vec3 s=vec3(0.);float r=length((v-vp)*vec2(asp,1.)),l=clamp(log2(r*B*zoom*130.+1.),0.,5.);for(int i=0;i<16;i++){vec2 u=turn(vp+(v-vp)*zoom*(1.-B*float(i)/15.),w);vec3 c=texture2D(P,clamp(mir((u-.5)*o.xy+.5),.003,.997),l).rgb;s+=o.z>.5?photo(c):dec(c);}return s/16.;}
vec3 scene(sampler2D P,sampler2D F,sampler2D N,vec4 k,vec3 o,vec2 d,float lit){
  vec2 p=(V-.5)*o.xy*(1.-push*.16)+.5+d,q=clamp(mir(p+m*.007),.003,.997);
  vec3 c=texture2D(P,q).rgb;c=o.z>.5?photo(c):dec(c);
  float fog=fb(q*vec2(3.,2.2)+vec2(t*.020,-t*.013)+fb(q*4.-t*.02));c*=mix(1.,.62+.72*fog,k.w);c*=1.+lit*.35;
  if(k.x>.05){float y=clamp(q.y,.004,.996)/3.;vec3 f=vec3(texture2D(F,vec2(q.x,y)).r,texture2D(F,vec2(q.x,y+.33333)).r,texture2D(F,vec2(q.x,y+.66667)).r);
    float I=dec(f.rrr).r,ph=atan(f.z-.5,f.y-.5),pu=pow(.5+.5*cos(ph-t*1.35),k.x>.6?9.:2.5);
    vec3 lo=k.z<.5?vec3(.03,.80,.16):k.z<1.5?vec3(.80,.52,.10):vec3(.25,.80,.75),hi=k.z<.5?vec3(.42,1.,.40):k.z<1.5?vec3(1.,.85,.45):vec3(.75,1.,.95);
    c+=k.x*mix(lo,hi,clamp(pu+lit*.4,0.,1.))*I*(pu*1.7+lit*2.6+surge*2.);}
  vec2 g=v*vec2(asp,1.);for(int i=0;i<2;i++){float s=i==0?13.:23.;vec2 w=g*s+vec2(t*.05,-t*.09)*(i==0?1.:1.7)+m*float(i+1)*.4,id=floor(w);float r=h(id+float(i)*17.);vec2 o=fract(w)-.5-.32*vec2(sin(r*40.+t*.3),cos(r*70.+t*.23));
    c+=vec3(.25,.9,.5)*step(.80,r)*smoothstep(.035,.0,length(o))*(.10+.5*fog*dot(c,vec3(1.)))*(.6+.4*sin(t*1.3+r*90.));}
  if(k.y>.5){vec4 f=texture2D(N,clamp(p+m*.022,.002,.998));c=c*(1.-f.a)+dec(f.rgb);}
  return c;}
void main(){
  vec2 e=vec2(1./96.,1./64.);float tr=max(0.,texture2D(Tr,v).r-.06);
  vec2 d=vec2(texture2D(Tr,v+vec2(e.x,0)).r-texture2D(Tr,v-vec2(e.x,0)).r,texture2D(Tr,v+vec2(0,e.y)).r-texture2D(Tr,v-vec2(0,e.y)).r)*.020;
  vec2 q=(v-wv.xy)*vec2(asp,1.);float D=length(q),ring=exp(-pow((D-wv.z*.75)/.07,2.))*exp(-wv.z*1.5);d+=normalize(q+1e-4)*ring*.012;
  float lit=tr*1.25+ring*2.2;vec3 a=vec3(0.),b=vec3(0.);
  vec3 c;V=v;
  if(op>0.){ // under the opening film: the first scene comes forward and settles
    float bl=.24*pow(max(0.,op*1.8-.8),1.3),zb=1./(1.+.34*op*op);V=vp+(v-vp)*zb;if(bl<.05)c=scene(Pb,Fb,Nb,kb,qb,d,lit);if(bl>0.){vec3 r=rush(Pb,qb,zb,bl,0.);c=bl<.05?mix(c,r,bl*20.):r;}V=v;}
  else if(mx<=0.)c=scene(Pa,Fa,Na,ka,qa,d,lit);else if(mx>=1.)c=scene(Pb,Fb,Nb,kb,qb,d,lit);
  else if(calm>.5)c=mix(scene(Pa,Fa,Na,ka,qa,d,lit),scene(Pb,Fb,Nb,kb,qb,d,lit),mx);
  else{
    // you are pulled backwards out of scene A until it is a point; scene B starts huge and smeared, then settles into its frame
    float in_=1.-mx,ga=smoothstep(0.,.30,mx),gb=1.-pow(1.-clamp((mx-.60)/.40,0.,1.),2.6),za=1.+6.*ga*ga,zb=mix(.30,1.,gb),fb=1.-smoothstep(.78,.99,mx);
    if(mx<.40){a=rush(Pa,qa,za,.55*ga,0.);if(ga<.25){V=vp+(v-vp)*za;a=mix(scene(Pa,Fa,Na,ka,qa,d,lit),a,smoothstep(0.,.25,ga));}vec2 e=vp+(v-vp)*za-.5;a*=(1.-smoothstep(.10,.50,ga)*smoothstep(.18,.56,length(e)))*(1.-smoothstep(.20,.36,mx));}
    if(mx>.58){float w=.22*(1.-gb);b=rush(Pb,qb,zb,.60*fb,w);if(fb<.35){V=turn(vp+(v-vp)*zb,w);b=mix(scene(Pb,Fb,Nb,kb,qb,d,lit),b,smoothstep(0.,.35,fb));}b*=smoothstep(.60,.74,mx)*(1.+.2*fb);}
    c=a+b;vec2 uv=vec2(v.x,1.-v.y),cd=(uv-vec2(vp.x,1.-vp.y))*.006*sin(3.14159*mx);vec4 s0=texture2D(Fs,uv);vec3 fl=vec3(texture2D(Fs,uv+cd).r,s0.g,texture2D(Fs,uv-cd).b);
    float fade=smoothstep(0.,.04,mx)*smoothstep(0.,.04,in_);c=c*(1.-s0.a*fade)+fl*fade*mix(vec3(.80),vec3(.70,.92,.70),.35)+texture2D(Fg,uv).rgb*.050*fade;
  }
  vec2 s=vec2(v.x,v.y);float sh=mix(smoothstep(.95,.05,s.x)*smoothstep(.05,.75,s.y),smoothstep(.28,.66,s.y),tall);
  float still=1.-sin(3.14159*clamp(mx,0.,1.));sh*=still;c*=1.-.86*sh;c*=1.-.62*smoothstep(.17,.03,v.y);c*=1.-dim*.88;
  c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);c*=(1.-.5*sh)*(1.-.45*still*smoothstep(.13,.04,v.y));c=pow(c,vec3(1./2.2));
  gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/170.,1.);}`;
function tex(src,alpha,mip){mip=mip&&Flight.ok;const g=gl,x=g.createTexture();g.bindTexture(g.TEXTURE_2D,x);g.pixelStorei(g.UNPACK_ALIGNMENT,1);
  if(src)g.texImage2D(g.TEXTURE_2D,0,alpha?g.RGBA:g.RGB,alpha?g.RGBA:g.RGB,g.UNSIGNED_BYTE,src);else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));
  for(const [a,b] of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,mip?g.LINEAR_MIPMAP_LINEAR:g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b);if(mip)g.generateMipmap(g.TEXTURE_2D);return x}
const isPhoto=n=>n.startsWith('photo:'),keyOf=n=>isPhoto(n)?n:n+(tall?'-t':'-w');
const blobOf=async f=>(await fetch('img/'+f)).blob();
// the opening film: one second of flight through the branches. Most browsers play it as a video. Safari often refuses
// a video that starts by itself, so there, and wherever else the video fails, the same film is drawn from pictures.
const Film={v:null,ok:false,pics:null,safari:/apple/i.test(navigator.vendor)};
const early=n=>window.openingFilm?.name===n?openingFilm.got:blobOf(n);
Film.add=t=>{const v=Film.v=document.createElement(t);v.className='film';v.setAttribute('aria-hidden','true');box.append(v);return v};
Film.load=()=>{Film.end();const c=navigator.connection;if(c&&(c.saveData||/2g/.test(c.effectiveType)))return; // saves data: the rush opens the site
  return Film.safari?Film.draw():Film.video()};
Film.video=async()=>{const v=Film.add('video');try{v.muted=v.playsInline=v.disableRemotePlayback=true;v.preload='auto';for(const a of['muted','playsinline'])v.setAttribute(a,'');
    v.src=Film.url=URL.createObjectURL(new Blob([await early('opening.mp4')],{type:'video/mp4'}));await new Promise((ok,no)=>{v.oncanplaythrough=ok;v.onerror=()=>no(v.error);v.load();setTimeout(ok,2500)});if(v.readyState<2)throw Error('film not ready');Film.ok=Film.v===v}catch(e){console.warn(e);if(Film.v===v)Film.draw()}};
Film.draw=async()=>{Film.end();const v=Film.add('canvas');try{
    const all=JSON.parse(await(await early('opening.json')).text()),step=tall?2:1,pics=[]; // 60 pictures a second, 30 on phones to spare their memory
    const one=async i=>{const b=atob(all[i]),a=new Uint8Array(b.length);for(let k=0;k<b.length;k++)a[k]=b.charCodeAt(k);const blob=new Blob([a],{type:'image/webp'});let m;try{m=await createImageBitmap(blob)}catch{m=new Image();m.src=URL.createObjectURL(blob);await m.decode();URL.revokeObjectURL(m.src)}pics[i]=m};
    const todo=[];for(let i=0;i<all.length;i+=step)todo.push(i);await Promise.all([0,1,2,3].map(async()=>{while(todo.length&&Film.v===v)await one(todo.shift())}));
    if(Film.v!==v){pics.forEach(m=>m.close?.());return}v.width=pics[0].width;v.height=pics[0].height;Film.pics=pics;Film.step2=step;Film.at=-1;Film.ok=true}catch(e){console.warn(e);if(Film.v===v)Film.end()}};
Film.end=()=>{Film.pics?.forEach(m=>m.close?.());Film.pics=null;if(Film.v){const v=Film.v;Film.v=null;v.remove();if(Film.url){v.src='';URL.revokeObjectURL(Film.url);Film.url=null}}Film.ok=false};
Film.paint=t=>{const n=Film.step2,i=Math.min(Film.pics.length-1,Math.floor(t*60/n)*n);if(i===Film.at||!Film.pics[i])return;Film.at=i;(Film.c=Film.v.getContext('2d',{alpha:false})).drawImage(Film.pics[i],0,0)};
Film.fail=()=>{if(!fly?.film)return Film.end();if(Film.v&&!Film.pics){Object.assign(fly,{film:false,go:false,w:4,t:0,held:0});Film.draw()}else{Film.end();Object.assign(fly,{film:false,t:0,k:.5})}}; // no video: pictures. No pictures either: the rush
Film.start=()=>{dispatchEvent(new Event('film'));fly.film=true;fly.t=0;if(Film.pics){Film.paint(0);Film.v.classList.add('on')}else{const v=Film.v;v.play().then(()=>v.classList.add('on'),e=>{if(Film.v===v)Film.fail()})}};
// the scene follows the film's own clock, then finishes settling by itself
Film.step=raw=>{const v=Film.v;if(v&&Film.pics){fly.t+=Math.min(raw,.1);Film.paint(fly.t)}else if(!v||v.ended||fly.t>1.2)fly.t+=Math.min(raw,.1);else if(v.currentTime>0){fly.t=v.currentTime;if(v.paused)fly.t=1.3}else if((fly.held=(fly.held||0)+raw)>1.5)return Film.fail();
  const e=Math.min(1,Math.max(0,(fly.t-.92)/.30)),f=e*e*(3-2*e);if(v){v.style.opacity=1-f;if(f===1)Film.end()}if(fly.t>1.25)land();if(fly.t>=2)fly=null};
async function grab(u){try{return await createImageBitmap(await(await fetch(u)).blob(),{premultiplyAlpha:'none'})}catch{const i=new Image();i.src=u;await i.decode();return i}}
async function load(n){
  const key=keyOf(n);if(store[key])return store[key].p;const s=store[key]={};
  const get=async f=>createImageBitmap(await(window.firstPics?.[f]?.catch(()=>blobOf(f))||blobOf(f)),{premultiplyAlpha:'none'});
  if(isPhoto(n)){s.p=grab(Photos.url(n.slice(6))).then(i=>{s.t=[tex(i,0,1),empty,empty];s.k=[0,0,0,FOG.photo];s.r=(i.naturalWidth||i.width)/(i.naturalHeight||i.height)}).catch(()=>{delete store[key]});return s.p}
  s.p=(async()=>{const k=HAS[n],[p,f,r]=await Promise.all([get(key+'.webp'),k&1?get(key+'-flow.webp'):null,k&2?get(key+'-front.webp'):null]);
    s.t=[tex(p,0,1),f?tex(f):empty,r?tex(r,1):empty];s.k=[k&1?GAIN[n]:0,k&2?1:0,HUE[n]||0,FOG[n]??1]})().catch(()=>{delete store[key]});return s.p}
function init(){
  const o={alpha:false,antialias:false};gl=cv.getContext('webgl2',o)||cv.getContext('webgl',o);if(!gl)return;const g=gl;Flight.init(g);
  try{const sh=(k,s)=>{const x=g.createShader(k);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x};
    prog=g.createProgram();g.attachShader(prog,sh(g.VERTEX_SHADER,'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}'));g.attachShader(prog,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(prog);g.useProgram(prog);
    g.bindBuffer(g.ARRAY_BUFFER,buf=g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const l=g.getAttribLocation(prog,'p');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
    for(const n of['m','ka','kb','qa','qb','wv','t','mx','dim','push','surge','asp','tall','calm','op','vp'])U[n]=g.getUniformLocation(prog,n);
    ['Pa','Fa','Na','Pb','Fb','Nb','Tr','Fs','Fg'].forEach((n,i)=>g.uniform1i(g.getUniformLocation(prog,n),i));empty=tex(null);trailTex=tex(tc);
  }catch(e){gl=null;console.warn(e)}}
const seedOf=(a,b)=>{let h=7;for(const c of a+'>'+b)h=(h*31+c.charCodeAt(0))%9973;return h};
let fly=null,shown=null; // last scene that was fully ready
function draw(){
  if(!gl||Stage.lost||fly?.open&&!fly.go)return;const g=gl,film=!!fly?.film,now=film?[fly.to,fly.to,1]:fly?(fly.dir<0?[fly.to,fly.from,1-fly.k]:[fly.from,fly.to,fly.k]):want;let A=store[keyOf(now[0])],B=store[keyOf(now[1])],k=now[2];
  if(!A?.t)A=B?.t?B:shown;if(!B?.t)B=A;if(!A?.t)return;shown=k<.5?A:B;
  const air=!calm&&Flight.ok&&k>0&&k<1?Flight.render(k,{W:cv.width,H:cv.height,seed:seedOf(now[0],now[1]),t:T,vp:Stage.vp(),m:[mx,my]}):null;
  g.useProgram(prog);g.bindBuffer(g.ARRAY_BUFFER,buf);[...A.t,...B.t,trailTex,air?.sharp||empty,air?.glow||empty].forEach((x,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,x)});g.activeTexture(g.TEXTURE6);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,tc);
  const a=W/H,z=.965,fit=s=>{const r=s.r||(tall?.6:1920/1152);return a>r?[z,z*r/a]:[z*a/r,z]};g.viewport(0,0,cv.width,cv.height);g.uniform3f(U.qa,...fit(A),A.r?1:0);g.uniform3f(U.qb,...fit(B),B.r?1:0);g.uniform2f(U.m,mx,my);g.uniform4f(U.ka,...A.k);g.uniform4f(U.kb,...B.k);g.uniform3f(U.wv,...wave);g.uniform2f(U.vp,...Stage.vp());
  for(const [n,x] of Object.entries({t:T,mx:k,dim,push:push*(1-Math.sin(Math.PI*k)),surge,asp:a,tall:tall?1:0,calm:air?0:1,op:film?Math.min(1,Math.max(.0001,(2-fly.t)/1.08)):0}))g.uniform1f(U[n],x);g.drawArrays(g.TRIANGLES,0,3);
  if(!Stage.live){Stage.live=true;if(fly?.open&&!film)fly.t=0;box.classList.add('on');if(!calm)setTimeout(()=>{if(!Stage.lost)Flight.warm({W:cv.width,H:cv.height,seed:1,t:0,vp:Stage.vp(),m:[0,0]})},700)}}
let landing=null;const land=()=>{const f=landing;landing=null;f?.()};Stage.landed=f=>{land();landing=f;setTimeout(()=>{if(landing===f)land()},fly?.open?20000:9000)}; // runs f once the flight is nearly over
let prev=0,px=-1,py=-1,moved=false;
// nothing is happening on screen: the scene only breathes, so 30 pictures a second are plenty. That halves the work for the battery
const saved_=(()=>{try{return +localStorage.getItem('stage-lite')||1}catch{return 1}})();let seenAt=0,busyAt=0,gap=16,few=0,quick=0,lite=Math.min(1,Math.max(.6,saved_)),next=lite;const lively=()=>{busyAt=performance.now()};
function frame(t){requestAnimationFrame(frame);const step=t-seenAt;seenAt=t;if(document.hidden||Stage.off?.()){prev=t;if(next!==lite){lite=next;size()}return} // changing size makes some browsers blink, so it waits until the scene is out of sight
  if(fly||want[2]>0&&want[2]<1||surge>.02||wave[2]<1.6)lively();if(t-busyAt>700&&t-prev<30)return;
  // a device that can't keep up gets a slightly softer picture, never a stuttering one
  if(!fly&&!calm&&step<400&&Stage.live){gap+=(step-gap)*.05;const now=next;if(gap>27&&(gap<32.3||gap>34.5)){quick=0;if(++few>90&&next===lite&&lite>.6)next=Math.max(.6,lite-.2)}else{few=0;if(gap<19&&++quick>900&&next===lite&&lite<1)next=Math.min(1,lite+.2)}
    if(next!==now){few=quick=0;try{localStorage.setItem('stage-lite',next)}catch{}}}
  const raw=(t-prev)/1000,dt=Math.min(.05,raw);prev=t;const e=x=>1-Math.exp(-dt*x);
  if(!calm)T+=dt;mx+=((calm?0:tx)-mx)*e(2.4);my+=((calm?0:ty)-my)*e(2.4);dim+=(Stage.dim-dim)*e(9);push+=(Stage.push-push)*e(2.2);surge*=Math.exp(-dt*1.7);wave[2]+=dt;
  if(Film.v&&!fly?.open)Film.end();
  if(fly?.open&&!fly.go){fly.w=(fly.w||0)+raw;if(!Film.v||fly.w>14){fly.go=true;Film.end()}else if(Film.ok&&store[keyOf(fly.to)]?.t){fly.go=true;Film.start()}} // the film gets a moment to load
  else if(fly?.film)Film.step(raw);
  else if(fly){fly.t+=Math.min(raw,.12);const q=Math.max(0,Math.min(1,fly.t/fly.s));fly.k=fly.open?.50+.50*(1-Math.pow(1-q,1.7)):q<.5?2*q*q:1-2*(1-q)*(1-q);if(fly.k>(fly.open?.90:.80))land();if(q>=1)fly=null}else land();
  if(fly&&!fly.open||fly?.go&&!fly.film||want[2]>0&&want[2]<1)Flight.pace(raw);
  tg.globalCompositeOperation='source-over';tg.fillStyle=`rgba(0,0,0,${Math.min(.5,dt*2.2)})`;tg.fillRect(0,0,96,64);
  if(moved&&px>=0){moved=false;tg.globalCompositeOperation='lighter';const r=11,g=tg.createRadialGradient(px*96,py*64,0,px*96,py*64,r);g.addColorStop(0,'rgba(255,255,255,.30)');g.addColorStop(1,'rgba(255,255,255,0)');tg.fillStyle=g;tg.fillRect(0,0,96,64)}
  draw()}
addEventListener('pointermove',e=>{lively();px=e.clientX/W;py=e.clientY/H;moved=true;if(e.pointerType==='mouse'){tx=(px-.5)*2;ty=(py-.5)*2}},{passive:true});
Stage.pulse=(x,y)=>{wave=[x/W,y/H,0]};addEventListener('pointerdown',e=>{if(!e.target.closest('.sheet'))Stage.pulse(e.clientX,e.clientY)},{passive:true});
Stage.surge=()=>surge=1;
// where the timeline leads: beside the text on wide screens, above it on phones
Stage.vp=()=>tall?[.5,.40]:[.56,.47];
// travel to another scene on its own, without scrolling
Stage.fly=(to,dir=1,s=2.1,wait=0)=>{const from=fly?fly.to:want[2]>.5?want[1]:want[0];want=[to,to,0];if(!gl||calm||from===to)return Stage.show(to);load(to);fly={from,to,dir,s,t:-wait,k:0};return true};
// the site opens on the film and settles on its first scene
Stage.arrive=(to,s=2.8)=>{if(!gl||calm||!Flight.ok)return false;fly={from:to,to,dir:1,s,t:0,k:.5,open:1};Film.load();return true};
const waiting=()=>document.body.classList.contains('opening');
Stage.show=(a,b=a,k=0)=>{if(fly&&!(a===fly.to&&k===0)&&!(b===fly.to&&k===1))fly=null;want=[a,b,k];if(gl){load(a);if(b!==a&&(k>0||!waiting()))load(b)}else{const n=k>.5?b:a;box.style.backgroundImage=isPhoto(n)?`linear-gradient(#060a0866,#060a08b3),url(${Photos.url(n.slice(6))})`:`url(img/${n}-${tall?'t':'w'}-still.webp)`}};
Stage.warm=n=>{if(gl&&!waiting())load(n)};
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();Stage.lost=true;box.classList.remove('on');box.classList.add('still')});
function size(){W=innerWidth;H=innerHeight;const was=tall;tall=W/H<.9;const k=lite*Math.min(devicePixelRatio||1,W>1000?1.5:1.75,2200/W);cv.width=W*k;cv.height=H*k;if(was!==tall)Stage.show(...want);draw()}
init();size();if(!gl||calm)box.classList.add('still');Stage.show('thread');addEventListener('resize',size);requestAnimationFrame(frame);
}
