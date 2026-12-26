// The blog's music. On the public site it is "Purpose Is Glorious" by Natalie Holt, played by SoundCloud's own player in the
// top bar. An original piece plays where that song can't, and carries on after it where SoundCloud only gives a preview.
// Music starts with the site when the browser allows sound, otherwise with the first tap, click or key. The speaker button
// turns it off and on, and the choice is remembered.
(()=>{
const FILE='music/theme.mp3',LOUD=.6,all=()=>document.querySelectorAll('.snd'),mem=v=>{try{if(v)localStorage.setItem('blog-music',v);return localStorage.getItem('blog-music')}catch{return null}};
let on=mem()!=='off',a=null,own=false,ramp=0,tries=0;
const going=()=>own||song.live;
const blobOf=async()=>(await fetch(FILE)).blob();
const show=()=>{const g=going();for(const b of all()){b.classList.toggle('on',g);b.setAttribute('aria-label',g?'Mute music':'Play music');b.title=g?'Mute music':'Play music'}};
const fade=(to,s,then)=>{clearInterval(ramp);const from=a.volume,t=performance.now();ramp=setInterval(()=>{const k=Math.min(1,(performance.now()-t)/s/1000);a.volume=from+(to-from)*k;if(k===1){clearInterval(ramp);then?.()}},40)};
const make=()=>{a=new Audio();a.loop=true;a.preload='none';a.volume=0;a.src=FILE;
  a.onpause=()=>{own=false;show()};a.onplaying=()=>{own=true;show();if(ctx&&!tries){ctx.close();ctx=null}};
  a.onerror=second};
// the second way, for a browser whose player refuses the file: the page plays the sound itself
let ctx=null;const AC=window.AudioContext||window.webkitAudioContext,safari=/apple/i.test(navigator.vendor);
const second=async()=>{if(tries++||!AC)return;try{ctx=ctx||new AC();const buf=await ctx.decodeAudioData(await(await blobOf()).arrayBuffer()),gain=ctx.createGain(),src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.connect(gain).connect(ctx.destination);gain.gain.value=0;let live=false,still=true;
    const old=a;a={get paused(){return still},get volume(){return gain.gain.value},set volume(v){gain.gain.value=v},get currentTime(){return live?1:0},onpause:old.onpause,onplaying:old.onplaying,
      play:()=>Promise.race([ctx.resume(),new Promise(z=>setTimeout(z,400))]).then(()=>{if(ctx.state!=='running')throw Error('waiting for a tap');if(!live){live=true;src.start()}still=false;a.onplaying()}),pause:()=>{still=true;ctx.suspend();a.onpause()}};
    old.onpause=old.onplaying=old.onerror=null;if(on&&!song.live)piece()}catch(e){console.warn(e)}};
const piece=()=>{if(!on||document.hidden||song.live)return;if(!a)make();const p=a.play();if(p)p.then(()=>{if(!on||song.live){a.pause();return}listen(false);fade(LOUD,2.5)},()=>{})};
const hush=()=>{if(a&&!a.paused)fade(0,.45,()=>a.pause());own=false};

// SoundCloud's player. It stays in its own frame and only messages go in and out, so none of its code runs in this page.
const HOST='https://w.soundcloud.com',box=document.getElementById('song');
const song={live:false,ready:false,over:!box,ours:false,at:0,frame:null,wait:0,ramp:0};
const tell=(method,value)=>song.frame?.contentWindow?.postMessage(JSON.stringify({method,value}),HOST);
song.load=()=>{if(song.frame||song.over)return;const f=song.frame=document.createElement('iframe');f.title='Purpose Is Glorious by Natalie Holt, on SoundCloud';f.allow='autoplay; encrypted-media';f.width=300;f.height=20;
  f.src=HOST+'/player/?url='+encodeURIComponent(box.dataset.track)+'&color=%235fd68c&inverse=true&auto_play=false&hide_related=true&show_comments=false&show_reposts=false&show_teaser=false';box.append(f)};
song.up=()=>{clearInterval(song.ramp);let v=0;song.ramp=setInterval(()=>{v=Math.min(70,v+4);tell('setVolume',v);if(v===70)clearInterval(song.ramp)},80)};
song.play=()=>{song.ours=false;song.told=true;tell('setVolume',0);tell('play')};
song.stop=()=>{clearInterval(song.ramp);song.ours=true;song.live=false;tell('pause')};
// the song gets a moment to begin; if it stays silent, the original piece plays
song.ask=()=>{if(song.wait)return;song.load();if(song.ready)song.play();song.wait=setTimeout(()=>{song.wait=0;if(!song.ready)song.over=true;if(!song.live)piece()},song.ready?2500:5000)};
addEventListener('message',e=>{if(e.origin!==HOST||!song.frame||e.source!==song.frame.contentWindow)return;let m;try{m=typeof e.data==='string'?JSON.parse(e.data):e.data}catch{return}
  const k=m?.method;
  if(k==='ready'){if(song.ready)return;song.ready=true;song.over=false;box.classList.add('on');for(const n of['play','pause','finish','playProgress','error'])tell('addEventListener',n);if(on&&!document.hidden&&!song.live)song.play()}
  else if(k==='play'){clearTimeout(song.idle);if(!song.told){song.ours=song.over=false;if(!on){on=true;mem('on')}}song.told=false}
  else if(k==='playProgress'){const t=m.value?.currentPosition||0;if(!t||song.ours)return;song.at=t;if(!song.live){if(!on||document.hidden){song.stop();return}song.live=true;clearTimeout(song.wait);song.wait=0;listen(false);hush();song.up();show()}}
  else if(k==='pause'){clearTimeout(song.idle);if(song.live&&!song.ours)song.idle=setTimeout(()=>{if(song.live){song.live=false;on=false;mem('off');show()}},500)}
  else if(k==='finish'){clearTimeout(song.idle);if(!song.live)return;if(song.at>6e4){tell('seekTo',0);song.told=true;tell('play');return}song.live=false;song.ours=true;song.over=true;piece();show()}
  else if(k==='error'){song.over=true;song.live=false;if(on)piece();show()}});

const start=()=>{if(!on||document.hidden||going())return;if(song.over){piece();return}if(safari)piece();song.ask()};
const stop=()=>{clearTimeout(song.wait);song.wait=0;if(song.frame)song.stop();hush();show()};
const flip=()=>{if(going()){on=false;mem('off');listen(false);stop()}else{on=true;mem('on');wake();start()}};
// browsers keep a page silent until the visitor touches it
const wake=()=>{if(safari&&!ctx&&!own&&AC){ctx=new AC();ctx.resume()}};
const first=e=>{if(!e.target.closest?.('.snd')){wake();start()}},KINDS=['pointerup','touchend','click','keydown'];
const listen=yes=>KINDS.forEach(k=>(yes?addEventListener:removeEventListener)(k,first,true));
for(const b of all())b.onclick=flip;show();
let was='';document.addEventListener('visibilitychange',()=>{if(document.hidden){was=song.live?'song':own?'own':'';if(song.live)song.stop();if(own){clearInterval(ramp);a.pause()}show()}else if(on&&was==='song'){song.ask()}else if(on&&was==='own')piece()});
if(on){listen(true);if(!navigator.connection?.saveData){let once=()=>{once=()=>{};if(safari){piece();setTimeout(song.load,7000)}else start()};addEventListener('film',()=>once());setTimeout(()=>once(),5000)}}
})();
