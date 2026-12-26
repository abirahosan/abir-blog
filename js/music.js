// The blog's music: an original piece. It starts with the site when the browser allows sound, otherwise with the first
// tap, click or key. The speaker button turns it off and on, and the choice is remembered.
(()=>{
const FILE='music/theme.mp3',LOUD=.6,all=()=>document.querySelectorAll('.snd'),mem=v=>{try{if(v)localStorage.setItem('blog-music',v);return localStorage.getItem('blog-music')}catch{return null}};
let on=mem()!=='off',a=null,going=false,ramp=0,tries=0;
const blobOf=async()=>(await fetch(FILE)).blob();
const show=()=>{for(const b of all()){b.classList.toggle('on',going);b.setAttribute('aria-label',going?'Mute music':'Play music');b.title=going?'Mute music':'Play music'}};
const fade=(to,s,then)=>{clearInterval(ramp);const from=a.volume,t=performance.now();ramp=setInterval(()=>{const k=Math.min(1,(performance.now()-t)/s/1000);a.volume=from+(to-from)*k;if(k===1){clearInterval(ramp);then?.()}},40)};
const make=()=>{a=new Audio();a.loop=true;a.preload='none';a.volume=0;a.src=FILE;
  a.onpause=()=>{going=false;show()};a.onplaying=()=>{going=true;show();if(ctx&&!tries){ctx.close();ctx=null}};
  a.onerror=second};
// the second way, for a browser whose player refuses the file: the page plays the sound itself
let ctx=null;const AC=window.AudioContext||window.webkitAudioContext,safari=/apple/i.test(navigator.vendor);
const second=async()=>{if(tries++||!AC)return;try{ctx=ctx||new AC();const buf=await ctx.decodeAudioData(await(await blobOf()).arrayBuffer()),gain=ctx.createGain(),src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.connect(gain).connect(ctx.destination);gain.gain.value=0;let live=false,still=true;
    const old=a;a={get paused(){return still},get volume(){return gain.gain.value},set volume(v){gain.gain.value=v},get currentTime(){return live?1:0},onpause:old.onpause,onplaying:old.onplaying,
      play:()=>Promise.race([ctx.resume(),new Promise(z=>setTimeout(z,400))]).then(()=>{if(ctx.state!=='running')throw Error('waiting for a tap');if(!live){live=true;src.start()}still=false;a.onplaying()}),pause:()=>{still=true;ctx.suspend();a.onpause()}};
    old.onpause=old.onplaying=old.onerror=null;if(on)start()}catch(e){console.warn(e)}};
const start=()=>{if(!on||document.hidden)return;if(!a)make();const p=a.play();if(p)p.then(()=>{if(!on){a.pause();return}listen(false);fade(LOUD,2.5)},()=>{})};
const stop=()=>{if(a&&!a.paused)fade(0,.45,()=>a.pause());going=false;show()};
const flip=()=>{if(going){on=false;mem('off');listen(false);stop()}else{on=true;mem('on');wake();start()}};
// browsers keep a page silent until the visitor touches it
const wake=()=>{if(safari&&!ctx&&!going&&AC){ctx=new AC();ctx.resume()}};
const first=e=>{if(!e.target.closest?.('.snd')){wake();start()}},KINDS=['pointerup','touchend','click','keydown'];
const listen=yes=>KINDS.forEach(k=>(yes?addEventListener:removeEventListener)(k,first,true));
for(const b of all())b.onclick=flip;show();
document.addEventListener('visibilitychange',()=>{if(!a)return;if(document.hidden){clearInterval(ramp);a.pause()}else if(on&&a.currentTime>0)start()});
if(on){listen(true);if(!navigator.connection?.saveData){let once=()=>{once=()=>{};start()};addEventListener('film',()=>once());setTimeout(()=>once(),5000)}}
})();
