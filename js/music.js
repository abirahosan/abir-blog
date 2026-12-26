// The blog's music. On the public site it is "Purpose Is Glorious" by Natalie Holt, streamed by SoundCloud's own
// player, out of sight like on the network roadmap, with a credit link in the footer. It loops. An original piece plays only
// where SoundCloud can't. On every visit a card asks to turn the sound on, once the film bars have fully closed in. The
// button with the bars turns it off and on. A copy of the blog without the card starts its music by itself.
(()=>{
const FILE='music/theme.mp3',LOUD=.6,all=()=>document.querySelectorAll('.snd'),mem=v=>{try{if(v)localStorage.setItem('blog-music',v);return localStorage.getItem('blog-music')}catch{return null}};
const card=document.getElementById('ask');let on=!card&&mem()!=='off',a=null,own=false,ramp=0,tries=0;
const going=()=>own||song.live;
const blobOf=async()=>(await fetch(FILE)).blob();
const show=()=>{const g=going();box?.classList.toggle('on',song.live);for(const b of all()){b.classList.toggle('on',g);b.setAttribute('aria-label',g?'Mute music':'Play music');b.title=g?'Mute music':'Play music'}};
const fade=(to,s,then)=>{clearInterval(ramp);const from=a.volume,t=performance.now();ramp=setInterval(()=>{const k=Math.min(1,(performance.now()-t)/s/1000);a.volume=from+(to-from)*k;if(k===1){clearInterval(ramp);then?.()}},40)};
const make=()=>{a=new Audio();a.loop=true;a.preload='none';a.volume=0;a.src=FILE;
  a.onpause=()=>{own=false;show()};a.onplaying=()=>{own=!a.muted;show();if(ctx&&!tries){ctx.close();ctx=null}};
  a.onerror=second};
// the second way, for a browser whose player refuses the file: the page plays the sound itself
let ctx=null;const AC=window.AudioContext||window.webkitAudioContext,safari=/apple/i.test(navigator.vendor);
const second=async()=>{if(tries++||!AC)return;try{ctx=ctx||new AC();const buf=await ctx.decodeAudioData(await(await blobOf()).arrayBuffer()),gain=ctx.createGain(),src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.connect(gain).connect(ctx.destination);gain.gain.value=0;let live=false,still=true;
    const old=a;a={get paused(){return still},get volume(){return gain.gain.value},set volume(v){gain.gain.value=v},get currentTime(){return live?1:0},onpause:old.onpause,onplaying:old.onplaying,
      play:()=>Promise.race([ctx.resume(),new Promise(z=>setTimeout(z,400))]).then(()=>{if(ctx.state!=='running')throw Error('waiting for a tap');if(!live){live=true;src.start()}still=false;a.onplaying()}),pause:()=>{still=true;ctx.suspend();a.onpause()}};
    old.onpause=old.onplaying=old.onerror=null;if(on&&!song.live)piece()}catch(e){console.warn(e)}};
const piece=()=>{if(!on||document.hidden||song.live)return;if(!a)make();a.muted=false;const p=a.play();if(p)p.then(()=>{if(!on||song.live){a.pause();return}own=true;show();listen(false);fade(LOUD,2.5)},()=>{})};
// Safari only lets the piece play later if it was started, silently, by the tap itself
const prime=()=>{if(!safari||own||song.live)return;if(!a)make();a.muted=true;a.play()?.catch(()=>{})};
const hush=()=>{if(a&&!a.paused)fade(0,.45,()=>a.pause());own=false};

// SoundCloud's player. It stays in its own frame and only messages go in and out, so none of its code runs in this page.
const HOST='https://w.soundcloud.com',box=document.getElementById('credit');
const song={live:false,ready:false,over:!box,ours:false,at:0,frame:null,wait:0,ramp:0,vol:0,len:0,sinks:false};
const tell=(method,value)=>song.frame?.contentWindow?.postMessage(JSON.stringify({method,value}),HOST);
song.load=()=>{if(song.frame||song.over)return;const f=song.frame=document.createElement('iframe');f.title='Music: Purpose Is Glorious by Natalie Holt, on SoundCloud';f.allow='autoplay; encrypted-media';f.tabIndex=-1;f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;left:-9999px;bottom:0;width:300px;height:120px;border:0;opacity:0;pointer-events:none';
  f.src=HOST+'/player/?url='+encodeURIComponent(box.href)+'&auto_play=false&hide_related=true&show_comments=false&show_reposts=false&show_teaser=false';document.body.append(f)};
song.go=(to,step,then)=>{clearInterval(song.ramp);song.ramp=setInterval(()=>{song.vol+=Math.sign(to-song.vol)*Math.min(step,Math.abs(to-song.vol));tell('setVolume',song.vol);if(song.vol===to){clearInterval(song.ramp);then?.()}},70)};
song.up=()=>{song.sinks=false;song.go(70,3)};
song.play=()=>{clearInterval(song.ramp);song.ours=false;song.told=true;song.vol=0;tell('setVolume',0);tell('play')};
song.stop=()=>{clearInterval(song.ramp);song.ours=true;song.live=false;song.go(0,14,()=>tell('pause'))};
// the song gets a moment to begin; if it stays silent, the original piece plays
song.ask=()=>{if(song.wait)return;song.load();if(song.ready)song.play();song.wait=setTimeout(()=>{song.wait=0;if(!song.ready)song.over=true;if(!song.live)piece()},song.ready?2500:5000)};
addEventListener('message',e=>{if(e.origin!==HOST||!song.frame||e.source!==song.frame.contentWindow)return;let m;try{m=typeof e.data==='string'?JSON.parse(e.data):e.data}catch{return}
  const k=m?.method;
  if(k==='ready'){if(song.ready)return;song.ready=true;song.over=false;for(const n of['play','pause','finish','playProgress','error'])tell('addEventListener',n);if(on&&!document.hidden&&!song.live)song.play()}
  else if(k==='play'){clearTimeout(song.idle);if(!song.told){song.ours=song.over=false;if(!on){on=true;mem('on')}}song.told=false}
  else if(k==='playProgress'){const t=m.value?.currentPosition||0;if(!t||song.ours)return;song.at=t;if(song.live&&!song.sinks&&t>3e3&&song.len-t<2200&&song.len>1e4){song.sinks=true;song.go(0,3)}if(!song.live){if(!on||document.hidden){song.stop();return}song.live=true;song.vol=0;tell('getCurrentSound');clearTimeout(song.wait);song.wait=0;listen(false);hush();song.up();show()}}
  else if(k==='getCurrentSound'){if(m.value?.duration)song.len=m.value.duration} // a preview's own length, not the song's
  else if(k==='pause'){clearTimeout(song.idle);if(song.live&&!song.ours)song.idle=setTimeout(()=>{if(song.live){song.live=false;on=false;mem('off');show()}},500)}
  else if(k==='finish'){clearTimeout(song.idle);if(!song.live)return;if(song.at>3e3){song.len=song.at;song.at=0;tell('seekTo',0);song.told=true;tell('play');song.up();return}song.live=false;song.over=true;piece();show()}
  else if(k==='error'){song.over=true;song.live=false;if(on)piece();show()}});

const start=()=>{if(!on||document.hidden||going())return;if(song.over){piece();return}prime();song.ask()};
const stop=()=>{clearTimeout(song.wait);song.wait=0;if(song.live)song.stop();hush();show()};
const flip=()=>{if(going()){on=false;mem('off');listen(false);stop()}else{on=true;mem('on');wake();start()}};
// browsers keep a page silent until the visitor touches it
const wake=()=>{if(safari&&!ctx&&!own&&AC){ctx=new AC();ctx.resume()}};
const first=e=>{if(!e.target.closest?.('.snd,#ask')){wake();start()}},KINDS=['pointerup','touchend','click','keydown'];
const listen=yes=>KINDS.forEach(k=>(yes?addEventListener:removeEventListener)(k,first,true));
for(const b of all())b.onclick=flip;show();
// the card waits for the bars to stand still; when a post is opened straight away there are no bars, so it waits for the post
if(card){const B=document.body.classList,bar=document.querySelector('.lbox');let calm=0;
  const look=setInterval(()=>{if(going()){clearInterval(look);return}
    const post=document.getElementById('read').open,busy=!B.contains('film')||B.contains('flying')||document.querySelector('dialog[open]:not(#read)');
    calm=!busy&&(post||/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/.test(getComputedStyle(bar).transform))?calm+1:0;
    if(calm>=(post?10:2)){clearInterval(look);song.load();card.showModal()}},120)}
if(card){const no=()=>{card.close()};document.getElementById('askOn').onclick=()=>{on=true;mem('on');card.close();wake();start()};
  document.getElementById('askNo').onclick=document.getElementById('askX').onclick=no;card.addEventListener('cancel',e=>{e.preventDefault();no()});card.addEventListener('click',e=>{if(e.target===card)no()})}
let was='';document.addEventListener('visibilitychange',()=>{if(document.hidden){was=song.live?'song':own?'own':'';if(song.live)song.stop();if(own){clearInterval(ramp);a.pause()}show()}else if(on&&was==='song'){song.ask()}else if(on&&was==='own')piece()});
if(on){listen(true);if(!navigator.connection?.saveData){let once=()=>{once=()=>{};if(safari)setTimeout(song.load,7000);else start();setTimeout(asks,5800)};addEventListener('film',()=>once());setTimeout(()=>once(),5000)}}
})();
