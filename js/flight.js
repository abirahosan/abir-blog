/* The rush between two posts. The camera flies backwards at speed: the scene you
   leave shrinks to a point, bundles of light stretch out of it, they bend and break
   into bright cloud, a flash, and the next scene settles out of the haze. */
{
const N0=2600,S0=56,Z=34;
const HEAD=`#version 300 es
precision highp float;precision highp int;
uniform float cam,seed,t,asp,f,roll,lat,px,k,wav,brk,glow;uniform vec2 vp;uniform int N,S;
float h1(uint n){n=(n<<13U)^n;n=n*(n*n*15731U+789221U)+1376312589U;n^=n>>15U;n*=2246822519U;n^=n>>13U;return float(n&0xffffffU)/16777215.;}
float H(int i,int j){return h1(uint(i)*1973U+uint(j)*9277U+uint(int(seed))*26699U+7U);}
vec2 cs(float a){return vec2(cos(a),sin(a));}
vec2 look(vec2 p){float c=cos(roll),s=sin(roll);return mat2(c,s,-s,c)*p;}
vec4 clip(vec2 q){return vec4(vp+2.*q/vec2(asp,1.),0.,1.);}
`;
// bundles: each is a rope of fine fibres running past the camera
const FIB=HEAD+`out float vx;out vec4 r;out float vA,vz,warm;flat out int dark;
int id,b;float th,ro,rr,a2,sq,w1,w2,ph;
vec2 at(float z){vec2 c=ro*cs(th)+wav*lat*(.20+.30*w1)*vec2(sin(z*.85+ph),cos(z*.70+ph*1.7))+wav*.10*vec2(sin(z*2.3+ph*3.),cos(z*2.1+ph));
  float open=1.+brk*(.9+1.6*w2)*(.5+.5*sin(z*.9+ph*2.));
  return c+rr*open*sq*cs(a2+z*(.55+.5*w1))+brk*.05*vec2(sin(z*3.1+a2*2.),cos(z*2.7+a2));}
vec2 scr(float z){return look(at(z))*f/max(z-cam,.03);}
void main(){id=gl_InstanceID/S;int sg=S-1-gl_InstanceID%S,NB=13;b=id%NB;dark=b>=11?1:0;
  th=6.2832*(floor(float(b)*.55+.01)*.618+H(1,2)+(H(b,1)-.5)*.20);ro=lat*(.30+1.25*H(b,2)*H(b,2));rr=(.028+.15*H(b,3)*H(b,4))*(dark==1?1.5:1.);ph=6.2832*H(b,5);w1=H(b,6);w2=H(b,7);
  a2=6.2832*H(id,10);sq=sqrt(H(id,11));r=vec4(H(id,12),H(id,13),H(id,14),H(b,8));
  float u=(float(sg)+float(gl_VertexID>>1))/float(S),side=float(gl_VertexID&1)*2.-1.,d=.10+17.*u*u*u*.55+17.*u*u*.45,z=cam+d,h=.05*d+.004;
  vec2 tn=scr(z+h)-scr(z-h),q=scr(z);float tl=length(tn);tn=tl>1e-6?tn/tl:vec2(1,0);
  float hw=(.0016+.0050*pow(r.y,5.))*(dark==1?2.2:1.)*f/d,tot=max(hw,px*1.1);vx=side*1.1;vz=z;
  // light runs along the bundle; when it breaks up, only bright pieces remain
  float n=.5+.5*sin(z*1.15+ph*2.+.8*sin(z*.43+ph)),piece=mix(1.,smoothstep(.35,.95,n)*1.7,brk);
  warm=.5+.5*sin(z*.5+ph*4.+r.x*2.);
  vA=min(1.,hw/tot)*smoothstep(.10,.5,d)*smoothstep(17.,9.,d)*glow*(dark==1?1.:piece);
  gl_Position=clip(q+vec2(-tn.y,tn.x)*side*tot*1.1);}`;
const FIBF=`#version 300 es
precision highp float;in float vx;in vec4 r;in float vA,vz,warm;flat in int dark;out vec4 o;uniform float brk;
void main(){float x=abs(vx),pr=smoothstep(1.,1.-max(fwidth(vx)*1.4,.1),x);if(pr*vA<.002)discard;
  if(dark==1){o=vec4(vec3(.002,.016,.010)*(1.+2.*r.x)*pr*vA*.8,pr*vA*.8);return;}
  float line=exp(-x*x*3.),run=pow(.5+.5*sin(vz*(.8+1.4*r.x)+r.z*40.),3.);
  vec3 g=mix(vec3(.025,.60,.075),vec3(.05,.66,.33),smoothstep(.45,.9,r.w)),w=vec3(.82,1.,.24);g=mix(g,w,smoothstep(.55,1.,warm)*(.25+.5*r.z));if(r.x>.93)g=vec3(1.,.62,.16);
  vec3 c=g*(.22+1.25*run)*line+vec3(.72,1.,.52)*pow(run,4.)*line*(.7+1.1*brk);float a=pr*vA;o=vec4(c*a*.20,a*.10);}`;
const DUS=HEAD+`out vec2 g;out float A;out float hue;uniform float vel;
void main(){int i=gl_InstanceID;float b=H(i,31),z0=H(i,32)*8.,d=.15+mod(z0-cam,8.);vec2 p=lat*(vec2(H(i,33),H(i,34))*2.-1.)*vec2(2.6,1.9);p+=normalize(p+1e-3)*.12;
  vec2 q=look(p)*f/d,q2=look(p)*f/(d+vel*(.5+d*.35)+.0001);vec2 ax=q-q2;float l=length(ax);ax=l>1e-5?ax/l:vec2(1,0);
  float R=max((.0012+.0030*b*b*b)*f/d,px*1.1);R=min(R,.009);vec2 e=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;g=e;hue=H(i,35);
  A=smoothstep(8.,5.,d)*smoothstep(.15,.6,d)*glow*(.25+b);gl_Position=clip((q+q2)*.5+ax*e.x*(R+l*.5)+vec2(-ax.y,ax.x)*e.y*R);}`;
const DUSF=`#version 300 es
precision highp float;in vec2 g;in float A;in float hue;out vec4 o;void main(){o=vec4((hue>.55?vec3(1.,.92,.38):hue>.2?vec3(.45,1.,.5):vec3(.6,1.,.95))*smoothstep(1.,.2,abs(g.x))*exp(-g.y*g.y*3.)*A*.30,0.);}`;
// the air you rush through: walls of glowing cloud wrapped round the flight path
const MED=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform float cam,seed,asp,roll,k,cover,heat,flash,brk;uniform vec2 vp;
float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+1.),f.x),f.y),f.z);}
float fb(vec3 p){return n(p)*.54+n(p*2.1+5.)*.29+n(p*4.4+9.)*.17;}
void main(){vec2 p=(v*2.-1.-vp)*vec2(asp,1.)*.5;float c=cos(-roll),s=sin(-roll);p=mat2(c,s,-s,c)*p;float r=length(p),sd=mod(seed,97.);vec2 d=p/max(r,1e-4);
  // two walls at different distances slide past at different speeds
  float z1=.50/(r+.035)+cam,z2=1.15/(r+.05)+cam;
  float a1=fb(vec3(d*2.1+3.,z1*.42+sd)),a2=fb(vec3(d*3.0+40.,z2*.30+sd)),fine=fb(vec3(d*7.5+9.,z1*.55+sd)),web=abs(fb(vec3(d*4.2+80.,z2*.75+sd))-.5);
  float body=smoothstep(.30,.72,a2),lamp=smoothstep(.60,.80,a1)*smoothstep(.02,.16,r),ray=pow(smoothstep(.42,.80,fine),2.);
  vec3 deep=mix(vec3(.002,.018,.017),vec3(.008,.048,.022),a1),lit=mix(vec3(.010,.105,.040),vec3(.070,.190,.028),smoothstep(.4,.7,a2));
  vec3 col=mix(deep,lit,heat*(.25+.9*body))+mix(vec3(.10,.70,.36),vec3(.62,1.,.70),lamp)*lamp*(.06+.62*heat)*smoothstep(.35,.7,fine+.12)+vec3(.42,.52,.13)*ray*heat*(.10+.42*smoothstep(.05,.5,r));
  col*=mix(1.,.30+.70*smoothstep(.0,.085,web),.75*(1.-flash*.4));
  col*=1.-.62*smoothstep(.45,1.05,r)*(1.-flash*.6);col+=vec3(.02,.13,.045)*exp(-r*r*14.)*heat;
  // the flash: sheets of light so close that nothing in them is sharp
  vec2 q=mat2(.80,.60,-.60,.80)*p;float sh=fb(vec3(q.x*.9+cam*.10,q.y*7.+sd,cam*.12)),sf=fb(vec3(q*1.5+7.,cam*.15+sd));
  vec3 bright=mix(vec3(.018,.130,.030),vec3(.27,.50,.19),smoothstep(.34,.70,sh*.62+sf*.38));bright*=1.12-.62*smoothstep(.1,1.05,r);col=mix(col,bright+col*.45,flash*.92);
  // it clears unevenly, like cloud thinning out
  float cl=clamp(cover*1.9-(1.-cover)*(.2+1.6*fb(vec3(p*3.2+20.,cam*.2+sd))),0.,1.);
  o=vec4(col*cl,cl);}`;
const BLUR=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D x;uniform vec2 vp;uniform float amt;
void main(){vec2 c=vp*.5+.5,d=v-c;vec4 s=vec4(0.);float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int i=0;i<13;i++){s+=texture(x,c+d*(1.-amt*((float(i)+j*.8)/13.)));}o=s/13.;}`;
const QUAD=`#version 300 es
out vec2 v;void main(){v=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(v*2.-1.,0,1);}`;
const DOWN=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D x;uniform vec2 p;uniform float first;
vec3 s(vec2 d){vec3 c=texture(x,v+d*p).rgb;return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.25):c;}
void main(){o=vec4(s(vec2(0))*.25+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125+(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625,1.);}`;
const UP=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D x;uniform vec2 p;
void main(){vec3 c=texture(x,v).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(x,v+d*p).rgb*2.+texture(x,v+(i<2?vec2(d.x,0):vec2(0,d.x))*p).rgb;}o=vec4(c/16.,1.);}`;
let g,P={},vao,T=[],X=[],w=0,h=0,fmt,ql=matchMedia('(pointer:coarse)').matches?.62:1,slow=0;
const Flight=window.Flight={ok:false};
const mk=(v,f)=>{const p=g.createProgram();for(const[k,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const x=g.createShader(k);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));g.attachShader(p,x)}
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));const u={},n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=g.getActiveUniform(p,i).name;u[a]=g.getUniformLocation(p,a)}return{p,u}};
Flight.init=gl=>{g=gl;try{if(!(gl instanceof WebGL2RenderingContext))return;const F=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');fmt=F?[g.RGBA16F,g.RGBA,g.HALF_FLOAT]:[g.RGBA8,g.RGBA,g.UNSIGNED_BYTE];gl.getExtension('OES_texture_half_float_linear');
  P={fib:mk(FIB,FIBF),med:mk(QUAD,MED),blur:mk(QUAD,BLUR),dus:mk(DUS,DUSF),down:mk(QUAD,DOWN),up:mk(QUAD,UP)};vao=g.createVertexArray();Flight.ok=true}catch(e){console.warn(e)}};
const target=(w,h)=>{const t=g.createTexture(),f=g.createFramebuffer();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,fmt[0],w,h,0,fmt[1],fmt[2],null);for(const[a,b]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b);
  g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f,w,h}};
function size(W,H){if(W===w&&H===h&&T.length)return;w=W;h=H;T.forEach(x=>{g.deleteTexture(x.t);g.deleteFramebuffer(x.f)});T=[target(W,H)];X.forEach(x=>{g.deleteTexture(x.t);g.deleteFramebuffer(x.f)});X=[target(W,H)];for(let i=0;i<6&&Math.min(W,H)>8;i++){W=Math.max(2,W>>1);H=Math.max(2,H>>1);T.push(target(W,H))}}
const put=(o,v)=>{for(const n in v)if(o.u[n]!==undefined){const x=v[n];n==='N'||n==='S'?g.uniform1i(o.u[n],x):x.length?g.uniform2f(o.u[n],...x):g.uniform1f(o.u[n],x)}};
// slower machines get a smaller picture and fewer fibres, never a stutter; the slowest get a plain fade
Flight.pace=dt=>{if(dt>.027)slow++;else if(slow>0)slow-=.5;if(slow>14){slow=0;if(ql>.45)ql*=.8;else if(dt>.06)Flight.ok=false}};
const ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
// draw one hidden frame early, so the first journey starts without a hitch
Flight.warm=o=>{if(Flight.ok)Flight.render(.5,o)};
Flight.render=(k,o)=>{const tall=o.H>o.W*1.1,sc=Math.min(1,(tall?1100:900)/o.H)*Math.sqrt(ql);size(Math.max(16,Math.round(o.W*sc)),Math.max(16,Math.round(o.H*sc)));
  const cam=500-Z*(.35*k+.65*k*k*(3-2*k)),flash=ss(.52,.66,k)*(1-ss(.68,.82,k)),amt=.04+.32*ss(.06,.56,k)*(1-ss(.70,1,k));
  const v={cam,k,seed:o.seed,t:o.t,asp:w/h,f:tall?.80:1.0,roll:(o.seed%2?-1:1)*(.55*ss(.25,.85,k)-.25),lat:tall?.60:1,px:1/h,vp:[o.vp[0]*2-1,1-o.vp[1]*2],N:Math.round(N0*ql),S:S0,
    wav:.10+.9*ss(.22,.55,k),brk:ss(.30,.56,k),glow:ss(.03,.20,k)*(1-ss(.72,.93,k)),vel:.25+1.6*ss(.1,.55,k)*(1-ss(.75,1,k)),cover:ss(.06,.26,k)*(1-ss(.68,.98,k)),heat:.16+.84*ss(.24,.60,k)*(1-.6*ss(.74,.95,k)),flash};
  g.bindVertexArray(vao);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,T[0].f);g.viewport(0,0,w,h);g.disable(g.BLEND);
  g.useProgram(P.med.p);put(P.med,v);g.drawArrays(g.TRIANGLES,0,3);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
  g.useProgram(P.fib.p);put(P.fib,v);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,v.N*S0);
  g.useProgram(P.dus.p);put(P.dus,v);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,Math.round(130*ql));g.disable(g.BLEND);
  // speed: everything is smeared outwards from the point you are leaving
  g.useProgram(P.blur.p);for(const[a,b,m]of[[T[0],X[0],amt],[X[0],T[0],amt/13]]){g.bindFramebuffer(g.FRAMEBUFFER,b.f);g.bindTexture(g.TEXTURE_2D,a.t);put(P.blur,{vp:v.vp,amt:m});g.drawArrays(g.TRIANGLES,0,3)}
  g.useProgram(P.down.p);for(let i=1;i<T.length;i++){g.bindFramebuffer(g.FRAMEBUFFER,T[i].f);g.viewport(0,0,T[i].w,T[i].h);g.bindTexture(g.TEXTURE_2D,T[i-1].t);put(P.down,{p:[1/T[i-1].w,1/T[i-1].h],first:i===1?1:0});g.drawArrays(g.TRIANGLES,0,3)}
  g.useProgram(P.up.p);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);for(let i=T.length-1;i>1;i--){g.bindFramebuffer(g.FRAMEBUFFER,T[i-1].f);g.viewport(0,0,T[i-1].w,T[i-1].h);g.bindTexture(g.TEXTURE_2D,T[i].t);put(P.up,{p:[1/T[i].w,1/T[i].h]});g.drawArrays(g.TRIANGLES,0,3)}g.disable(g.BLEND);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindVertexArray(null);return{sharp:T[0].t,glow:T[1].t}};
}
