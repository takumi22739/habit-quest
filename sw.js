// 習慣クエスト：オフラインでも開けるようにするキャッシュ
const CACHE = 'habit-quest-12.3';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // 更新チェック用のリクエスト（?v=）はキャッシュせず、そのままネットへ
  if (new URL(req.url).searchParams.has('v')) return;
  // Apple Musicの曲情報（iTunes検索API）はキャッシュしない
  if (new URL(req.url).hostname === 'itunes.apple.com') return;
  // ページ本体：まずネット、だめならキャッシュ（更新がすぐ反映される）
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // それ以外（アイコン・フォント）：キャッシュを先に使い、裏で更新
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
