/* Posts, reading, writing and settings. */
{
const $=i=>document.getElementById(i);
const SCENES={thread:'Threads',tree:'Tree',tunnel:'Star tunnel',glass:'Behind glass',core:'Fibres',valley:'Valley',hole:'Black hole',planet:'Green planet',door:'Doorway',chart:'Star map',circuit:'Circuit tree',storm:'Storm'},TURN=['tree','valley','hole','door','tunnel','circuit','planet','glass','storm','chart','core'];
const KINDS={thought:'Thought',story:'Story',link:'Link'};
const ce=(t,txt)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;return e};
const str=v=>typeof v==='string'?v:'';
const plain=s=>str(s).replace(/\[photo \d+\]/gi,' ').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/^\s*(#+|>|-) /gm,'').replace(/\*/g,'').replace(/\s+/g,' ').trim();
const meta=p=>day(p)+(p.kind==='story'?`, ${mins(p)} min read`:'')+(p.sample?' (sample post)':'');
// a short opening that ends on a whole sentence where it can
const lead=(s,n)=>{if(s.length<=n)return s;const i=s.slice(0,n).search(/[.!?।][^.!?।]*$/);return i>38?s.slice(0,i+1):cut(s,n)};
const cut=(s,n)=>s.length>n?s.slice(0,n).replace(/\s+\S*$/,'').replace(/[\s.,;:-]+$/,'')+'…':s;
const short=p=>new Date(p.at||0).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const label=p=>p.title||cut(plain(p.body),90)||p.photos?.find(x=>x.cap)?.cap||(p.photos?.length?'Photo':'Untitled');
const day=p=>new Date(p.at||0).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
const mins=p=>Math.max(1,Math.round(plain(p.body).split(' ').length/210));
const safeUrl=u=>/^https:\/\/\S+$/i.test(str(u))?u:'';
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return''}};
const say=t=>{const x=$('toast');x.textContent=t;try{x.hidePopover()}catch{}x.showPopover?.();clearTimeout(say.t);const wait=Math.max(2600,t.length*75);say.t=setTimeout(()=>{try{x.hidePopover()}catch{}},wait)};
const tidy=(id,d)=>({id,title:str(d.title),body:str(d.body),kind:KINDS[d.kind]?d.kind:'thought',url:safeUrl(d.url),scene:SCENES[d.scene]||/^photo:[\w-]{6,80}$/.test(d.scene)?d.scene:'',color:str(d.color),shape:str(d.shape),at:+d.at||0,sample:!!d.sample,photos:Array.isArray(d.photos)?d.photos.filter(x=>x&&/^[\w-]{6,80}$/.test(x.id)).slice(0,40).map(x=>({id:x.id,n:+x.n||1,w:+x.w||3,h:+x.h||2,cap:str(x.cap).slice(0,200)})):[],tags:Array.isArray(d.tags)?d.tags.filter(t=>typeof t==='string').slice(0,8):[]});

let posts=[],drafts=[],db=null,me=null,owner=false,ready=false,kind='all',site={},sig='';

/* ---------- the film: one full-screen scene for each recent post ---------- */
const S=window.Stage,sceneOf=p=>p.scene||TURN[(posts.length-1-posts.indexOf(p))%TURN.length];
let film=[],at=0;
function buildFilm(){
  film=[{el:$('intro'),scene:'thread',name:'Start'}];
  $('frames').replaceChildren(...posts.slice(0,8).map(p=>{
    const f=ce('div'),h=ce('h2',p.title||cut(plain(p.body),180)||label(p)),x=p.title?lead(plain(p.body.split(/\n\s*\n/)[0]),150):'',a=ce('div'),b=ce('button',p.kind==='link'?'Open the link post':p.kind==='story'?'Read the story':'Open');
    f.className='frame '+(p.title?'':'thought');const m=ce('p',meta(p));m.className='meta';f.append(m,h);if(x){const s=ce('p',x);s.className='sub';f.append(s)}
    a.className='acts';b.className='btn main';b.setAttribute('aria-label',b.textContent+': '+label(p));b.onclick=()=>open_(p.id);a.append(b);f.append(a);film.push({el:f,scene:sceneOf(p),name:label(p),p});return f}));
  $('film').style.height=(film.length-1)*STEP*100+100+'svh';lay();
  $('time').replaceChildren(...film.map((f,i)=>{const b=ce('button'),n=ce('i',cut(f.name,30));b.append(n);b.setAttribute('aria-label',f.name);b.onclick=()=>go(i);return b}));$('time').hidden=film.length<2;roll();
}
const smooth=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
// one post to the next is a journey of a screen and a half
const STEP=1.6,calm=smooth==='auto';let tall_=innerHeight,cur_=0;
const lay=()=>{tall_=$('shot').offsetHeight||innerHeight;};
const go=i=>{busyGo=true;clearTimeout(go.t);go.t=setTimeout(()=>busyGo=false,1600);scrollTo({top:$('film').offsetTop+i*STEP*tall_,behavior:smooth})};
let busyGo=false,run=0,down=false;$('cue').onclick=()=>go(1);
const goal=()=>Math.max(0,Math.min(film.length-1,(scrollY-$('film').offsetTop)/(STEP*tall_)));
function roll(){if(reading)return;if(calm||Math.abs(goal()-cur_)>4)cur_=goal();if(!run)run=requestAnimationFrame(step);place()}
let last_=0;
function step(t){const dt=Math.min(.05,(t-(last_||t-16))/1000),g=goal();last_=t;cur_+=(g-cur_)*(1-Math.exp(-dt*8));if(Math.abs(g-cur_)<.0008){cur_=g;run=0;last_=0}else run=requestAnimationFrame(step);if(!reading)place()}
const when=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
function place(){
  const n=film.length;at=Math.min(cur_,n-1);
  film.forEach((f,i)=>{const d=at-i;
    if(Melt.on){const a=f.el.querySelector('.acts'),near=Math.abs(d)<.03;f.el.style.visibility=Math.abs(d)<1&&(near||d>-.98&&d<.98)?'visible':'hidden';f.el.style.opacity=1;f.el.style.transform='';if(a)a.style.opacity=near&&!Melt.busy()&&!document.body.classList.contains('opening')?1:0;f.el.inert=!near;return}
    const q=Math.max(0,1-Math.max(0,Math.abs(d)-.12)*6);f.el.style.visibility=q>.01?'visible':'hidden';f.el.style.opacity=q;
    // you are pulled backwards: the post you leave shrinks away, the next one settles into its frame
    f.el.style.transform=calm?'':`scale(${(d>0?1/(1+d*3.2):1-d*1.3).toFixed(4)})`;f.el.inert=q<.5});
  [...$('time').children].forEach((b,i)=>b.style.setProperty('--p',Math.max(0,Math.min(1,at-i+1))));
  const ab=$('about').getBoundingClientRect().top<innerHeight*.98,i=Math.floor(at),j=Math.min(n-1,i+1),k=at-i,m=Math.max(0,Math.min(1,(k-.12)/.76));
  if(Melt.on&&n){if(k>.03&&k<.97&&Melt.busy())Melt.finish();Melt.between(film[i].el,film[j].el,i===j?0:k)}
  if(ab)S.show('glass');else if(n){S.show(film[i].scene,film[j].scene,m);if(film[j+1])S.warm(film[j+1].scene);if(film[i-1])S.warm(film[i-1].scene)}
  // the date runs from one post to the other while you travel
  const w=$('when'),o=Math.max(0,Math.min(1,(Math.sin(Math.PI*m)-.35)*2.4));w.style.opacity=ab||Melt.on?0:o;if(o&&n>1){const a=film[i].p?.at??Date.now(),b=film[j].p?.at??a;w.textContent=when(a+(b-a)*m*m*(3-2*m))}
  S.dim=0;S.push=0;$('deck').classList.toggle('start',n>1&&at<.03);$('deck').classList.toggle('past',$('list').getBoundingClientRect().top<innerHeight*.97);
}
// if you stop halfway, the journey finishes by itself
let rest=0;const settle=()=>{clearTimeout(rest);rest=setTimeout(()=>{if(reading||down||busyGo||calm)return;const g=goal(),k=g-Math.floor(g);if(g<film.length-1&&k>.012&&k<.988&&$('list').getBoundingClientRect().top>innerHeight)go(Math.round(g+(k>.5?.0:.0)))},260)};
addEventListener('scroll',settle,{passive:true});for(const e of['touchstart','pointerdown'])addEventListener(e,()=>{down=true},{passive:true});for(const e of['touchend','touchcancel','pointerup','pointercancel'])addEventListener(e,()=>{down=false;settle()},{passive:true});
const become=(old,el,back)=>{const a=el.querySelector('.acts');if(a){a.style.transition='none';a.style.opacity=0;setTimeout(()=>a.style.transition='',80)}Melt.into(old,el,back,.8,()=>{if(!reading)place()});place()};
// the words now on screen, in a scene or in an open post
const onScreen=()=>{if(reading)return[...Melt.words($('rhead')),...$('rbody').children,...$('rnext').children];const f=film[Math.round(cur_)];return f&&$('list').getBoundingClientRect().top>innerHeight*.4?Melt.words(f.el):[]};
const HOME=/^#?(all|top|posts|about)?$/,bare=()=>{try{history.replaceState(null,'',location.pathname+location.search)}catch{location.hash='all'}};
let reading=false,replay;{const B=document.body.classList,open=HOME.test(location.hash)&&S.arrive('thread');const start=()=>{B.remove('opening');B.add('film');if(Melt.on&&!reading&&scrollY<innerHeight*.05)become(null,$('intro'),.4);else if(!reading)place();setTimeout(()=>B.add('seen'),5200)};if(open){B.add('opening');S.landed(start)}else setTimeout(start,700);replay=()=>{if(!S.arrive('thread'))return;B.remove('film','seen');B.add('opening');S.landed(start)}} // the blog's name plays the opening again
S.off=()=>{if(reading)return $('rmain').getBoundingClientRect().top<-170;const l=$('list').getBoundingClientRect();return l.top<=0&&l.bottom>=innerHeight};
addEventListener('scroll',roll,{passive:true});addEventListener('resize',()=>{lay();roll()});

/* ---------- list ---------- */
$('seg').innerHTML=[['all','All'],['thought','Thoughts'],['story','Stories'],['link','Links']].map(([k,n])=>`<button data-k="${k}" aria-pressed="${k==='all'}">${n}</button>`).join('');
$('seg').onclick=e=>{const k=e.target.dataset.k;if(!k)return;kind=k;for(const b of $('seg').children)b.ariaPressed=b.dataset.k===k;rows()};
$('q').oninput=()=>rows();
function rows(){
  const q=$('q').value.trim().toLowerCase();
  const l=posts.filter(p=>(kind==='all'||p.kind===kind)&&(!q||(p.title+' '+p.body+' '+p.tags.join(' ')).toLowerCase().includes(q)));
  $('rows').replaceChildren(...l.map((p,i)=>{
    const li=ce('li'),b=ce('button');b.className=p.kind;b.append(ce('h3',p.title||cut(plain(p.body),200)||label(p)),ce('small',short(p)));
    const x=[p.url&&host(p.url),p.title&&lead(plain(p.body.split(/\n\s*\n/)[0]),150),p.tags.map(t=>'#'+t).join(' ')].filter(Boolean).join('  ');if(x)b.append(ce('p',x));if(p.photos[0]){const im=ce('img');im.src=src(p.photos[0]);im.alt='';im.loading='lazy';b.append(im)}
    // the thread: one line down the list, with a short branch to every post
    const lx=8,nx=innerWidth>640?32:22,y=innerWidth>640?40:32;li.insertAdjacentHTML('beforeend',`<svg aria-hidden="true"><line x1="${lx}" x2="${lx}" y1="0" y2="${i===l.length-1?y-(nx-lx-4):'100%'}"/><path d="M${lx} ${y-(nx-lx-4)}L${nx-4-3} ${y-3}"/><circle cx="${nx-4}" cy="${y}" r="4"/></svg>`);
    b.onclick=()=>open_(p.id);li.prepend(b);return li}));
  $('none').hidden=!!l.length;
  $('none').textContent=!ready?'':posts.length?'No posts match. Try another word or choose All.':owner?'No posts yet. Press “Write” to add the first one.':'No posts yet.';
}
function render(){
  const s=JSON.stringify(posts);$('state').textContent=posts.length?'':owner?'No posts yet. Press “Write” to add the first one.':'No posts yet';
  $('latest').hidden=$('lucky').hidden=!posts.length;if(s!==sig){sig=s;buildFilm()}rows();route();
}

/* ---------- reader ---------- */
let cur=null;
function inline(el,s){
  const re=/\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g;let i=0,m;
  while(m=re.exec(s)){el.append(s.slice(i,m.index));if(m[1])el.append(ce('strong',m[1]));else if(m[2])el.append(ce('em',m[2]));else{const a=ce('a',m[3]);a.href=m[4];el.append(a)}i=re.lastIndex}
  el.append(s.slice(i));return el}
const src=x=>Photos.url(x.id);
function figure(list){
  const g=ce('div');g.className='photos'+(list.length>1?' many':'');
  for(const x of list){const f=ce('figure'),b=ce('button'),im=ce('img');im.src=src(x);im.alt=x.cap||'Photo';im.width=x.w;im.height=x.h;im.loading='lazy';im.onerror=()=>{b.replaceWith(ce('p','This photo can’t be shown'))};
    b.type='button';b.setAttribute('aria-label','Enlarge photo'+(x.cap?': '+x.cap:''));b.onclick=()=>zoom(x);b.append(im);const q=x.w/x.h;f.style.flex=`${q} 1 ${list.length>1?Math.round(q*110)+'px':'0'}`;f.append(b);if(x.cap)f.append(ce('figcaption',x.cap));g.append(f)}
  return g}
function zoom(x){$('zimg').src=src(x);$('zimg').alt=x.cap||'Photo';$('zcap').textContent=x.cap;$('zoom').showModal()}
$('zoom').onclick=()=>$('zoom').close();
// [photo 2] on its own line shows that photo there; several on one line sit side by side; unplaced photos go last
function article(p,only){
  const used=new Set(),out=[];
  for(const x of str(p.body).replace(/\r/g,'').replace(/^[ \t]*((?:\[photo \d+\][ \t]*)+)$/gim,'\n\n$1\n\n').split(/\n\s*\n/)){
    const l=/^\s*(\[photo \d+\]\s*)+$/i.test(x)?[...x.matchAll(/\d+/g)].map(m=>p.photos.find(q=>q.n===+m[0])).filter(Boolean):null;
    if(l){l.forEach(q=>used.add(q));if(l.length)out.push(figure(l))}else if(!only)out.push(...text(x.replace(/\[photo \d+\]/gi,'')))}
  for(const q of p.photos)if(!used.has(q)&&p.scene!=='photo:'+q.id)out.push(figure([q]));return out}
const text=s=>str(s).replace(/\r/g,'').split(/\n\s*\n/).filter(x=>x.trim()).map(x=>{
  x=x.trim();const L=x.split('\n');
  if(/^#+ /.test(x)&&L.length===1)return inline(ce('h3'),x.replace(/^#+ /,''));
  if(L.every(l=>/^>/.test(l)))return inline(ce('blockquote'),L.map(l=>l.replace(/^>\s?/,'')).join(' '));
  if(L.every(l=>/^- /.test(l))){const u=ce('ul');L.forEach(l=>u.append(inline(ce('li'),l.slice(2))));return u}
  const p=ce('p');L.forEach((l,i)=>{if(i)p.append(ce('br'));inline(p,l)});return p});
let home_='';
function open_(id){if(location.hash==='#'+id)route();else location.hash=id}
function route(){
  const p=posts.find(x=>'#'+x.id===location.hash),d=$('read');
  if(!p){shut();return}
  const old=Melt.on?Melt.take(onScreen()):null;
  const was=reading?posts.indexOf(cur):0;cur=p;reading=true;if(!home_)home_=document.title;document.body.classList.add('reading');const flew=S.fly(sceneOf(p),!was||posts.indexOf(p)>=was?1:-1,2.1,old?.34:0);S.push=1;if(!flew)S.surge();if(flew){S.landed(()=>{if(!Melt.on)document.body.classList.remove('flying')});document.body.classList.add('flying')}const solo=!p.title;
  $('read').className=solo?'thought':'';$('rtitle').textContent=solo?plain(p.body)||label(p):p.title;
  $('rmeta').textContent=meta(p)+(p.tags.length?'  '+p.tags.map(t=>'#'+t).join(' '):'');
  $('rlink').replaceChildren();if(p.url){const a=ce('a','Open '+host(p.url));a.href=p.url;$('rlink').append(a)}
  $('rbody').replaceChildren(...article(p,solo));$('rmain').hidden=!$('rbody').childElementCount;
  const n=posts[(posts.indexOf(p)+1)%posts.length];$('rnext').hidden=n===p;$('rnextT').textContent=cut(label(n),90);$('rnext').onclick=()=>open_(n.id);
  $('rdel').textContent='Delete';if(!d.open)d.showModal();if(d.dataset.id!==p.id)d.scrollTop=0;$('rclose').blur();S.warm(sceneOf(n));d.dataset.id=p.id;if(Melt.on)Melt.into(old,$('rhead'),flew?1.62+(old?.34:0):.4,.8,null,()=>document.body.classList.remove('flying'));document.title=label(p)+' | '+(site.name||home_);bar();
}
const bar=()=>{const d=$('read'),m=d.scrollHeight-d.clientHeight;$('prog').style.transform=`scaleX(${m>4?d.scrollTop/m:0})`;if(reading)S.dim=Math.min(1,d.scrollTop/(innerHeight*.7))};
let left=null;const shut=()=>{if(!$('read').open)return;if(Melt.on)left=Melt.take(onScreen());$('read').close()};$('read').oncancel=e=>{if(e.target===$('read')&&Melt.on)left=Melt.take(onScreen())};
$('read').onscroll=()=>{bar();if($('read').scrollTop>4)Melt.finish?.()};
$('read').onclose=()=>{reading=false;document.body.classList.remove('reading');const f=film[Math.round(cur_)];if(f&&$('list').getBoundingClientRect().top>0){const lead=left?.34:0;S.fly(f.scene,-1,1,lead);if(Melt.on){become(left,f.el,.8+lead);left=null}}else Melt.finish?.();roll();if(posts.some(x=>'#'+x.id===location.hash))bare();document.body.classList.remove('flying');document.title=site.name||home_};
$('rclose').onclick=shut;
addEventListener('hashchange',route);
$('lucky').onclick=e=>{const o=posts.filter(p=>p!==cur);const l=o.length?o:posts;if(l.length)open_(l[Math.random()*l.length|0].id)};
// a long way goes straight there instead of racing through every scene in between
const jump=y=>{const far=Math.abs(y-scrollY)>innerHeight*2.5;if(far)Melt.finish?.();scrollTo({top:y,behavior:far?'instant':smooth});if(far){cur_=goal();place()}};
$('up').onclick=()=>jump(0);$('latest').onclick=()=>posts[0]&&open_(posts[0].id);
$('brand').onclick=e=>{e.preventDefault();if(scrollY<9)replay();else jump(0)};
for(const a of document.querySelectorAll('#nav a[href="#posts"],#nav a[href="#about"]'))a.onclick=e=>{e.preventDefault();jump($(a.hash==='#posts'?'list':'about').getBoundingClientRect().top+scrollY)};

/* ---------- writing ---------- */
let editing=null,shots=[],pending=0,assets=null; const KEY='random-things-unsent';
const radios=(box,name,list,html)=>$(box).innerHTML=list.map(k=>`<label><input type="radio" name="${name}" id="${name}-${k}" value="${k}">${html(k)}</label>`).join('');
radios('fkind','kind',Object.keys(KINDS),k=>`<i>${KINDS[k]}</i>`);
radios('fscene','scene',['auto',...Object.keys(SCENES)],k=>`<i${k==='auto'?'':` style="--im:url(img/${k}-thumb.webp)"`}>${k==='auto'?'Choose for me':SCENES[k]}</i>`);
const F=$('form'),val=()=>({title:$('ftitle').value.trim(),body:$('fbody').value.trim(),kind:F.elements.kind.value,scene:F.elements.scene.value==='auto'?'':F.elements.scene.value,color:editing?.color||'',shape:editing?.shape||'',photos:shots.map(({id,n,w,h,cap})=>({id,n,w,h,cap})),url:F.elements.kind.value==='link'?$('furl').value.trim():'',tags:[...new Set($('ftags').value.split(',').map(t=>t.trim().replace(/^#/,'')).filter(Boolean))].slice(0,8)});
function fill(p){shots=(p.photos||[]).map(x=>({...x}));strip();$('ftitle').value=p.title||'';$('fbody').value=p.body||'';$('furl').value=p.url||'';$('ftags').value=(p.tags||[]).join(', ');
  F.elements.kind.value=p.kind||'thought';F.elements.scene.value=p.scene||'auto';look()}
function look(){const v=val();$('urlBox').hidden=v.kind!=='link';$('thint').hidden=v.kind!=='thought'}
const keep=()=>{look();if(!editing)try{localStorage.setItem(KEY,JSON.stringify(val()))}catch{}};F.oninput=keep;
/* photos */
const token=n=>`[photo ${n}]`,note=t=>$('pmsg').textContent=t;
function put(n){const t=$('fbody'),a=t.selectionStart??t.value.length,b=t.value.slice(0,a),c=t.value.slice(t.selectionEnd??a),x=(b&&!/\n\n$/.test(b)?(/\n$/.test(b)?'\n':'\n\n'):'')+token(n)+(/^\n\n/.test(c)?'':/^\n/.test(c)?'\n':'\n\n');t.value=b+x+c;t.selectionStart=t.selectionEnd=(b+x).length;keep()}
function strip(){
  // every photo in the post can also be its full-screen background
  const was=F.elements.scene?.value;for(const m of $('fscene').querySelectorAll('.mine'))m.remove();
  $('fscene').firstElementChild.after(...shots.map(x=>{const l=ce('label'),i=ce('input'),n=ce('i','Your photo '+x.n);l.className='mine';i.type='radio';i.name='scene';i.value='photo:'+x.id;i.id='scene-photo-'+x.n;n.style.setProperty('--im',`url("${x.url||src(x)}")`);l.append(i,n);return l}));
  F.elements.scene.value=[...F.elements.scene].some(i=>i.value===was)?was:'auto';
  $('shots').replaceChildren(...shots.map(x=>{const li=ce('li'),im=ce('img'),m=ce('div'),c=ce('input'),row=ce('div'),a=ce('button','Put in text'),d=ce('button','Remove');
    im.src=x.url||src(x);im.alt='';c.value=x.cap||'';c.maxLength=200;c.placeholder='Caption';c.setAttribute('aria-label','Caption for photo '+x.n);c.id='cap-'+x.n;c.oninput=()=>x.cap=c.value.trim();
    a.type=d.type='button';a.className=d.className='btn';a.onclick=()=>put(x.n);d.onclick=()=>{shots=shots.filter(y=>y!==x);if(!editing)dropPhotos([x]);$('fbody').value=$('fbody').value.replace(new RegExp(`\\n*\\[photo ${x.n}\\]\\n*`,'gi'),'\n\n').trim();strip();keep()};
    row.append(a,d);m.append(ce('span','Photo '+x.n),c,row);li.append(im,m);return li}),...Array.from({length:pending},()=>{const li=ce('li');li.className='wait';li.append(ce('span','Adding photo'));return li}));
}
// photos are made smaller before upload, which also strips the place and camera details stored in them
async function shrink(f){
  if(f.type==='image/gif'){const b=await createImageBitmap(f);return{blob:f,w:b.width,h:b.height}}
  const b=await createImageBitmap(f),k=Math.min(1,2000/Math.max(b.width,b.height)),c=ce('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);const g=c.getContext('2d');g.fillStyle='#fff';if(f.type!=='image/png')g.fillRect(0,0,c.width,c.height);g.drawImage(b,0,0,c.width,c.height);
  let o=await new Promise(z=>c.toBlob(z,'image/webp',.86));if(!o||(o.type!=='image/webp'&&f.type!=='image/png'))o=await new Promise(z=>c.toBlob(z,'image/jpeg',.88));return{blob:o,w:c.width,h:c.height}}
const WHY={too_large:'That photo is too big. Try a smaller one.',quota_or_state:'The photo storage is full. Remove some photos and try again.',rate_limited:'Too many photos at once. Wait a moment and try again.',upstream_auth:'Reload the page and sign in again, then add the photo.'};
async function addPhotos(files){
  const l=[...files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name));if(!l.length)return note('Choose a picture file, such as JPG or PNG.');
  if(!assets)return note('Photos can’t be added in this view. Sign in as the owner first.');
  if(shots.length+l.length>40)return note('A post can hold up to 40 photos.');
  note('');const mine=session;pending+=l.length;strip();let bad='';
  for(const f of l){
    try{const p=await shrink(f).catch(()=>{throw{code:'unreadable'}});let u;try{u=await assets.upload(p.blob)}catch(e){if(e?.code!=='store_unavailable')throw e;await new Promise(z=>setTimeout(z,1500));u=await assets.upload(p.blob)}
      if(mine!==session){assets.delete(u.id).catch(()=>{});continue}
      const n=Math.max(0,...shots.map(x=>x.n))+1;shots.push({id:u.id,url:u.url,n,w:p.w,h:p.h,cap:''});put(n)
    }catch(e){bad=e?.code==='unreadable'?`“${f.name}” can’t be opened by this browser. Save it as JPG and try again.`:WHY[e?.code]||'A photo wasn’t added. Check your connection and try again.'}
    if(mine===session){pending--;strip()}
  }
  if(mine===session){note(bad);keep()}}
let session=0;
$('padd').onclick=()=>$('pfile').click();$('pfile').onchange=()=>{addPhotos($('pfile').files);$('pfile').value=''};
F.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files')){e.preventDefault();F.classList.add('drop')}});
F.addEventListener('dragleave',e=>{if(!F.contains(e.relatedTarget))F.classList.remove('drop')});
F.addEventListener('drop',e=>{F.classList.remove('drop');if(e.dataTransfer.files.length){e.preventDefault();addPhotos(e.dataTransfer.files)}});
$('fbody').addEventListener('paste',e=>{const f=[...e.clipboardData.files].filter(x=>/^image\//.test(x.type));if(f.length){e.preventDefault();addPhotos(f)}});
// a stored photo is deleted only when no post or draft uses it any more
const dropPhotos=(old,except)=>{if(!assets)return;const live=new Set([...posts.filter(p=>p.id!==except),...drafts.filter(p=>p.id!==except)].flatMap(p=>p.photos.map(x=>x.id)));for(const x of old)if(!live.has(x.id))assets.delete(x.id).catch(()=>{})};

function compose(p,isDraft){session++;pending=0;note('');
  editing=p?{id:p.id,photos:p.photos||[],at:p.at,color:p.color,shape:p.shape,draft:!!isDraft}:null;$('etitle').textContent=p?(isDraft?'Finish your draft':'Edit post'):'Write a post';
  $('pub').textContent=p&&!isDraft?'Save changes':'Publish';$('save').hidden=!!(p&&!isDraft)||!me;$('emsg').textContent='';
  let u={};if(!p)try{u=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
  fill(p||u);listDrafts();if(!$('edit').open)$('edit').showModal();$('ftitle').focus()}
function listDrafts(){const l=drafts.filter(d=>!editing||d.id!==editing.id);$('draftBox').hidden=!l.length||(editing&&!editing.draft);
  $('drafts').replaceChildren(...l.map(d=>{const b=ce('button',cut(label(d),40));b.type='button';b.className='btn';b.onclick=()=>compose(d,true);return b}))}
const newId=v=>{const s=(v.title||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40);return(s?s+'-':'post-')+Date.now().toString(36)};
const forget=()=>{try{localStorage.removeItem(KEY)}catch{}};
let busy=false;
async function store(draft){
  const v=val();if(busy)return;
  if(pending)return $('emsg').textContent='Wait until the photos have been added';
  if(!v.title&&!v.body&&!shots.length)return $('emsg').textContent='Write a title or some text first';
  if(!draft&&v.kind!=='thought'&&!v.title)return $('emsg').textContent='Add a title. Only thoughts can go without one.';
  if(!draft&&v.kind==='link'&&!safeUrl(v.url))return $('emsg').textContent='The link address must start with https://';
  if(!db)return $('emsg').textContent='Saving isn’t available in this view. Your text is kept in this browser.';
  busy=true;$('emsg').textContent='Saving';
  try{const id=editing?editing.id:newId(v),was=editing&&!editing.draft;
    if(draft)await db.doc(`data/users/${me}/${id}`).set({...v,at:Date.now()});
    else{await db.doc('posts/'+id).set({...v,at:was?editing.at:Date.now()});if(editing&&editing.draft)await db.doc(`data/users/${me}/${id}`).delete()}
    if(!editing)forget();else{const now=new Set(v.photos.map(x=>x.id));dropPhotos(editing.photos.filter(x=>!now.has(x.id)),id)}$('edit').close();say(draft?'Draft saved':was?'Changes saved. Visitors see them in about a minute':'Published. Visitors see it in about a minute')
  }catch(e){$('emsg').textContent=window.Owner.why(e)}busy=false}
F.onsubmit=e=>{e.preventDefault();store(false)};$('save').onclick=()=>store(true);
$('ecancel').onclick=()=>$('edit').close();$('writeBtn').onclick=()=>{if(owner)compose()};
$('redit').onclick=()=>{if(!owner)return;const p=cur;$('read').close();compose(p)};
$('rdel').onclick=async()=>{if(!owner)return;const b=$('rdel');if(b.textContent==='Delete')return b.textContent='Delete for good';
  try{const id=cur.id,old=cur.photos;await db.doc('posts/'+id).delete();dropPhotos(old,id);$('read').close();say('Deleted')}catch{say('Not deleted. Try again.')}};

/* ---------- settings ---------- */
function brand(){
  if(site.name){$('name').textContent=$('foot').textContent=$('brand').textContent=site.name;if(!reading)document.title=site.name}
  if('tag' in site)$('tag').textContent=site.tag;if(site.about)$('aboutText').textContent=site.about}
try{site=JSON.parse(localStorage.getItem('blog-site'))||{}}catch{} // the name from last time, so a new one shows straight away
brand();
$('setBtn').onclick=()=>{if(!owner)return;$('sname').value=$('name').textContent;$('stag').value=$('tag').textContent;$('sabout').value=$('aboutText').textContent;$('smsg').textContent='';$('settings').showModal()};
$('scancel').onclick=()=>$('settings').close();
$('sform').onsubmit=async e=>{e.preventDefault();try{await db.doc('site/main').set({name:$('sname').value.trim(),tag:$('stag').value.trim(),about:$('sabout').value.trim()});$('settings').close();say('Settings saved. Visitors see them in about a minute')}catch(e){$('smsg').textContent=window.Owner.why(e)}};

/* ---------- start ---------- */
film=[{el:$('intro'),scene:'thread',name:'Start'}];$('latest').hidden=$('lucky').hidden=true;roll();rows();
(async()=>{
  const slow=setTimeout(()=>{if(!ready)$('state').textContent='Posts are taking a while. Check your connection.'},10000);
  const use=n=>window.Host?.use?window.Host.use(n).catch(()=>null):null;
  use('user')?.then(async u=>{if(!u)return;owner=await u.isOwner();if(!owner)return;me=await u.id();use('assets')?.then(a=>{assets=a;$('padd').hidden=!a;$('phint').hidden=!a});
    for(const b of document.querySelectorAll('.own'))b.hidden=false;if(ready)render();
    const d=await use('db');if(d&&me)d.collection('data/users/'+me).onSnapshot(s=>{drafts=s.docs.map(x=>tidy(x.id,x.data())).sort((a,b)=>b.at-a.at);listDrafts()},()=>{})});
  db=await use('db');
  if(!db){clearTimeout(slow);$('state').textContent='The posts didn’t load. Reload the page to try again.';$('latest').hidden=$('lucky').hidden=true;return}
  db.doc('site/main').onSnapshot(s=>{if(s.exists){site=s.data();brand();try{localStorage.setItem('blog-site',JSON.stringify(site))}catch{}}},()=>{});
  db.collection('posts').onSnapshot(s=>{clearTimeout(slow);ready=true;posts=s.docs.map(x=>tidy(x.id,x.data())).sort((a,b)=>b.at-a.at);render()},
    ()=>{clearTimeout(slow);if(!ready)$('state').textContent='The posts didn’t load. Reload the page to try again.'});
})();
}
