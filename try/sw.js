/* Service Worker النسخة التجريبية: بيشتغل بس جوّا /try/، وما بيستعمل Cache Storage أبداً (هيداك مشترك مع الأساسي، والأساسي بيمسح منو كل شي مش إلو).
   نسخ «بلا نت» محفوظة بقاعدة لحالها. */
const DB='petra3d-try:sw',SC=self.registration.scope,CORE=['./','./manifest.webmanifest','./brand/petra_logo_flat.png'];
let dbp=null;const db=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();dbp=null};ok(r.result)};r.onerror=()=>{dbp=null;no(r.error)}}));
const op=(m,f)=>db().then(d=>new Promise((ok,no)=>{const t=d.transaction('f',m),r=f(t.objectStore('f'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)}));
const keyOf=u=>{u=new URL(u,SC);const p=u.origin+u.pathname;return p.replace(/index\.html$/,'')};
const put=async(u,res)=>{try{const b=await res.blob(),t=res.headers.get('content-type')||b.type;await op('readwrite',s=>s.put({b,t},keyOf(u)))}catch(e){}};
const hit=async u=>{try{const x=await op('readonly',s=>s.get(keyOf(u)));return x?new Response(x.b,{headers:{'content-type':x.t}}):null}catch(e){return null}};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(Promise.all(CORE.map(p=>fetch(new URL(p,SC),{cache:'no-store'}).then(r=>r.ok&&put(new URL(p,SC),r)).catch(()=>{}))))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(SC))return;
 const net=()=>fetch(q,{cache:'no-store'}).then(r=>{if(r.ok)e.waitUntil(put(q.url,r.clone()));return r});
 if(/\.(png|jpe?g|webp|gif|svg)$/i.test(new URL(q.url).pathname))e.respondWith(hit(q.url).then(h=>h||net()));
 else e.respondWith(net().catch(async x=>{const h=await hit(q.url)||(q.mode==='navigate'?await hit(SC):null);if(h)return h;throw x}))});
