const CACHE='familia-public-v1';
const STATIC=['/offline.html','/offline.js','/logo-igreja-familia.png','/app-icon.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(STATIC))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('familia-public-')&&name!==CACHE)await caches.delete(name);await self.clients.claim();})()));
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
 if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).catch(()=>caches.match('/offline.html')));return;}
 if(STATIC.includes(url.pathname))event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
});
self.addEventListener('push',event=>event.waitUntil((async()=>{
 let value={};try{value=event.data?.json()||{};}catch{}
 const messages={bible:{title:'FAMILIA IGREJA',body:'Bíblia diária · Separe um momento para ler a Palavra e fazer seu devocional.',url:'/?page=bible'},schedule:{title:'FAMILIA IGREJA',body:'Escalas · Confira seu convite ou lembrete e informe sua participação.',url:'/?page=notifications'},event:{title:'FAMILIA IGREJA',body:'Cultos e eventos · Confira o próximo encontro e prepare-se para participar.',url:'/?page=notifications'},important:{title:'FAMILIA IGREJA',body:'Você tem um aviso importante. Abra o app para consultar os detalhes.',url:'/?page=notifications'}};
 const message=messages[value.kind]||messages.important;
 await self.registration.showNotification(message.title,{body:message.body,icon:'/logo-igreja-familia.png',badge:'/logo-igreja-familia.png',tag:typeof value.tag==='string'?value.tag:'familia-important',renotify:false,data:{url:message.url}});
 if(self.navigator?.setAppBadge)await self.navigator.setAppBadge(1).catch(()=>{});
})()));
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{const target=event.notification.data?.url==='/?page=bible'?'/?page=bible':'/?page=notifications';const url=new URL(target,self.location.origin).href;const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const client of windows)if(new URL(client.url).origin===self.location.origin){await client.navigate(url);return client.focus();}return self.clients.openWindow(url);})());});
