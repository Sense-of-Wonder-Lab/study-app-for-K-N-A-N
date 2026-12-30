// 更新するときは VERSION を必ず上げる(上げないと古いままになる)
const VERSION = 'manabi-6.9.0';
const FILES = ['./', './index.html', './app.js', './data.js', './monsters.js', './levels.js', './dressup.js', './heroes.js', './rewards.js', './dressup-extra.js', './kanji.js', './kanji-data.js', './hirameki.js', './island.js', './isle-build.js', './manifest.json',
  './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  // 新しい版の ダウンロードが おわったら すぐに きりかえる(「更新」ボタンを おさなくても よい)。
  // 切りかわると ページ側が よみなおす(ゲームの とちゅうなら おわってから)
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('manabi-') && k !== VERSION).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
// オフライン優先: キャッシュにあればそれを使う(更新はバージョンで管理)
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => caches.match('./index.html'))));
});
