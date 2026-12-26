// Where the posts live. Everyone reads data/blog.json. Only the owner can write: saving goes through GitHub with the
// owner's own key, and GitHub refuses it for anyone else. Drafts never leave the owner's browser.
(()=>{
const REPO='abirahosan/abir-blog',FILE='data/blog.json',API='https://api.github.com/repos/'+REPO,KEY='abir-blog-key',MY='abir-blog-drafts';
const $=i=>document.getElementById(i),copy=x=>JSON.parse(JSON.stringify(x)),mem=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{return null}};
let S=null,key=mem(KEY),drafts=JSON.parse(mem(MY)||'{}'),subs=[];
const call=async(path,o={},k=key)=>{const r=await fetch(API+path,{cache:'no-store',...o,headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(k?{Authorization:'Bearer '+k}:{})}});if(!r.ok)throw Object.assign(Error('GitHub '+r.status),{status:r.status});return r.status===204?null:r.json()};
const b64=async blob=>{const a=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s)};
const text=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
// is this key allowed to write here? GitHub answers, not the page
const check=async k=>!!(await call('',{},k)).permissions?.push;
const mine=(async()=>{if(!key)return false;try{return await check(key)}catch(e){if(e.status===401)mem(KEY,key=null);return false}})();
const load=(async()=>{if(await mine)try{return S=JSON.parse(text((await call(`/contents/${FILE}?ref=main`)).content))}catch{}
  const r=await fetch(FILE+'?'+Date.now(),{cache:'no-store'});if(!r.ok)throw Error(r.status);return S=await r.json()})();load.catch(()=>{});
const tell=()=>subs.forEach(f=>f());
// always changes the newest version, so nothing written on another device is lost
let line=Promise.resolve();
const save=(what,fn)=>line=line.catch(()=>{}).then(async()=>{if(!await mine)throw Object.assign(Error('not the owner'),{status:403});
  for(let n=0;;n++){const f=await call(`/contents/${FILE}?ref=main`),D=JSON.parse(text(f.content));fn(D);
    try{await call('/contents/'+FILE,{method:'PUT',body:JSON.stringify({message:what,branch:'main',sha:f.sha,content:await b64(new Blob([JSON.stringify(D,null,1)]))})});S=D;tell();return}
    catch(e){if(e.status!==409||n>3)throw e;await new Promise(z=>setTimeout(z,600*(n+1)))}}});
const local=(id,d)=>{d?drafts[id]=copy(d):delete drafts[id];mem(MY,JSON.stringify(drafts));tell()};
const watch=(f,bad)=>{load.then(()=>{subs.push(f);f()},e=>bad?.(e))};
const db={doc:p=>{const[a,b]=p.split('/'),id=p.split('/').pop(),own=a==='data',site=p==='site/main';return{
    set:async d=>own?local(id,d):save(site?'Update settings':(S.posts[id]?'Edit: ':'Post: ')+(d.title||'thought'),D=>{if(site)D.site=copy(d);else D.posts[b]=copy(d)}),
    delete:async()=>own?local(id):save('Delete a post',D=>{delete D.posts[b]}),
    onSnapshot:(f,bad)=>watch(()=>f({exists:site?!!S.site:!!S.posts[b],data:()=>site?S.site:S.posts[b]}),bad)}},
  collection:c=>({onSnapshot:(f,bad)=>watch(()=>f({docs:Object.entries(c==='posts'?S.posts:drafts).map(([id,d])=>({id,data:()=>d}))}),bad)})};
// photos are files in photos/. The end of an id says which kind of picture it is
const fresh={},EXT={'image/webp':'webp','image/jpeg':'jpg','image/png':'png','image/gif':'gif'},file=id=>{const m=/^(.+)-(webp|jpg|png|gif)$/.exec(id);return m?`photos/${m[1]}.${m[2]}`:`photos/${id}.webp`};
window.Photos={url:id=>fresh[id]||file(id)};
const assets={upload:async b=>{const x=EXT[b.type]||'jpg',id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+'-'+x;
    try{await call('/contents/'+file(id),{method:'PUT',body:JSON.stringify({message:'Add a photo',branch:'main',content:await b64(b)})})}catch(e){throw{code:e.status===401?'upstream_auth':e.status===422?'too_large':'upstream_error'}}
    return{id,url:fresh[id]=URL.createObjectURL(b)}},
  delete:async id=>{const f=await call(`/contents/${file(id)}?ref=main`);await call('/contents/'+file(id),{method:'DELETE',body:JSON.stringify({message:'Remove a photo',branch:'main',sha:f.sha})})}};
window.Host={use:async n=>n==='user'?{isOwner:()=>mine,id:async()=>'owner'}:n==='assets'?(await mine?assets:null):n==='db'?db:null};
// ---- owner sign in
const why=e=>({401:'Your GitHub key has ended. Sign out under Owner and sign in with a new one.',403:'GitHub didn’t allow this. The key needs Contents: Read and write for abir-blog.',404:'The key can’t reach abir-blog. Make one that includes this repository.'})[e?.status]||'Not saved. Check your connection and try again.';
window.Owner={why};
addEventListener('DOMContentLoaded',()=>{
  $('ownBtn').onclick=async()=>{const on=await mine;$('otitle').textContent=on?'You are signed in':'Owner sign in';$('oin').hidden=$('okeyBox').hidden=on;$('ogo').textContent=on?'Sign out':'Sign in';$('omsg').textContent='';$('okey').value='';$('owner').showModal()};
  $('ocancel').onclick=()=>$('owner').close();
  $('oform').onsubmit=async e=>{e.preventDefault();if(await mine){mem(KEY,null);location.reload();return}
    const k=$('okey').value.trim();if(!k)return $('omsg').textContent='Paste the key first';$('omsg').textContent='Checking';$('ogo').disabled=true;
    try{if(await check(k)){mem(KEY,k);history.replaceState(null,'',location.pathname);location.reload();return}$('omsg').textContent='This key belongs to someone who can’t write here'}
    catch(x){$('omsg').textContent=x.status===401?'GitHub doesn’t know this key. Copy it again':x.status===404?'The key can’t reach abir-blog. Make one that includes this repository':'Couldn’t reach GitHub. Try again'}$('ogo').disabled=false}});
})();
