/* Service Worker النسخة التجريبية: بيشتغل بس جوّا /try/، وما بيستعمل Cache Storage أبداً (هيداك مشترك مع الأساسي، والأساسي بيمسح منو كل شي مش إلو).
   نسخ «بلا نت» محفوظة بقاعدة لحالها. التطبيق بيفتح فوراً من المحفوظ وبيتحدّث بالخلفية، متل الأساسي (app/sw.js). */
const DB='petra3d-try:sw',SC=self.registration.scope,CORE=['./','./manifest.webmanifest','./brand/petra_logo_flat.png','./fonts/noto-pdf-arabic-400.woff2', './fonts/noto-pdf-arabic-700.woff2', './fonts/noto-pdf-latin-400.woff2', './fonts/noto-pdf-latin-700.woff2', './fonts/noto-pdf-latin-ext-400.woff2', './fonts/noto-pdf-latin-ext-700.woff2', './fonts/noto-pdf-math-400.woff2', './fonts/noto-pdf-math-700.woff2', './fonts/noto-pdf-symbols-400.woff2', './fonts/noto-pdf-symbols-700.woff2'];
let dbp=null;const db=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();dbp=null};ok(r.result)};r.onerror=()=>{dbp=null;no(r.error)}}));
const op=(m,f)=>db().then(d=>new Promise((ok,no)=>{const t=d.transaction('f',m),r=f(t.objectStore('f'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)}));
const keyOf=u=>{u=new URL(u,SC);const p=u.origin+u.pathname;return p.replace(/index\.html$/,'')};
const put=async(u,res)=>{try{const b=await res.blob(),t=res.headers.get('content-type')||b.type;await op('readwrite',s=>s.put({b,t,m:Date.parse(res.headers.get('last-modified'))||0},keyOf(u)))}catch(e){}},raw=u=>op('readonly',s=>s.get(keyOf(u))).catch(()=>null);
const hit=async u=>{const x=await raw(u);return x?new Response(x.b,{headers:{'content-type':x.t,...(x.m?{'last-modified':new Date(x.m).toUTCString()}:{})}}):null};
/* k = تاريخ النسخة المحفوظة: الصفحة بتقارنو بتاريخها هي، لأنو المحفوظ ممكن يكون جديد والشاشة المفتوحة قديمة */
const tell=async()=>{for(const w of await self.clients.matchAll({type:'window',includeUncontrolled:true}))if(w.url.startsWith(SC))w.postMessage('petra-new')};
/* TM: وقت كل خطوة، للوحة القياس (uptime.html)؛ ما بيغيّر شي بالفحص نفسو */
let TM={};const kb=t=>Math.round(t.length/1024);
let busy=null;const refresh=()=>busy||(busy=(async()=>{TM={go:Date.now()};try{const r=await fetch(SC,{cache:'no-cache'});TM.hdr=Date.now();if(!r.ok)return{s:'err'};const t=await r.clone().text();TM.body=Date.now();TM.kb=kb(t);const o=await raw(SC),m=Date.parse(r.headers.get('last-modified'))||0;if(!/<\/html>\s*$/i.test(t))return{s:'err'};const eq=o&&await o.b.text()===t;TM.cmp=Date.now();if(o&&(eq||o.m&&m&&m<o.m))return{s:'same',m:Math.max(m,o.m||0),k:o.m};await put(SC,r);TM.put=Date.now();if(o)await tell();return{s:o?'new':'same',m,k:m}}catch(e){return{s:'err'}}finally{busy=null}})());
/* قياس كامل: نفس الخطوات مع تنزيل حقيقي، والحفظ باسم مؤقت بينمسح. ما بيغيّر النسخة المحفوظة */
const full=async()=>{const M={go:Date.now()},K=SC+'~time';try{const r=await fetch(SC+'?t='+M.go,{cache:'no-store'});M.hdr=Date.now();const c=r.clone(),t=await r.text();M.body=Date.now();M.kb=kb(t);const o=await raw(SC);if(o)await o.b.text()===t;M.cmp=Date.now();await put(K,c);M.put=Date.now();await op('readwrite',s=>s.delete(keyOf(K)))}catch(e){M.s='err'}return M};
self.addEventListener('message',e=>{const rcv=Date.now(),say=m=>e.source&&e.source.postMessage({petra:'time',rcv,end:Date.now(),...m});
 if(e.data==='petra-time')e.waitUntil(full().then(m=>say({k:'f',...m})));
 if(e.data==='petra-check'){const join=!!busy;e.waitUntil(refresh().then(r=>{say({k:'c',join,...TM,s:r.s});e.ports[0]&&e.ports[0].postMessage(r)}))}});
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(Promise.all([raw(SC).then(o=>o?refresh():0),...CORE.map(async p=>p==='./'&&await raw(SC)?0:fetch(new URL(p,SC),{cache:'no-cache'}).then(r=>r.ok&&put(new URL(p,SC),r)).catch(()=>{}))]))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(SC))return;const u=new URL(q.url);
 const net=o=>fetch(q,o).then(r=>{if(r.ok)e.waitUntil(put(q.url,r.clone()));return r});
 if(/\.(png|jpe?g|webp|gif|svg|woff2?)$/i.test(u.pathname))e.respondWith(hit(q.url).then(h=>h||net()));
 else if(q.mode==='navigate'&&keyOf(q.url)===SC&&!u.searchParams.has('t'))e.respondWith(hit(SC).then(h=>{if(!h)return net();e.waitUntil(new Promise(r=>setTimeout(r,1500)).then(refresh));return h}));
 else e.respondWith(net({cache:'no-store'}).catch(async x=>{const h=await hit(q.url)||(q.mode==='navigate'?await hit(SC):null);if(h)return h;throw x}))});
