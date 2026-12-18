import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
const files = [
  '/',
  '/pip.svg',
  '/bay.webp',
  ...fs.readdirSync('dist/assets').map((n) => '/assets/' + n),
]
fs.writeFileSync(
  'dist/sw.js',
  `const key='piplo-${randomUUID()}';
const files=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('piplo-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
const url=new URL(e.request.url);
if(e.request.method!=='GET'||url.origin!==location.origin||!files.includes(url.pathname))return;
e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match(url.pathname))))
});`,
)
