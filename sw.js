/* 小票机 · 离线壳与安装支持 */
const CACHE = 'xux-shell-v1';
const SHELL = [
  '/Xux/',
  '/Xux/index.html',
  '/Xux/manifest.json',
  '/Xux/assets/icon-192.png',
  '/Xux/assets/icon-512.png',
  '/Xux/assets/icon-maskable-512.png',
  '/Xux/assets/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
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
  const url = new URL(req.url);

  // 站外的字体等资源：网络优先，失败就放行
  if (url.origin !== location.origin) return;

  // 页面：网络优先，断网回落到缓存
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    e.respondWith(
      fetch(req).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put('/Xux/index.html', copy)).catch(() => {});
        return r;
      }).catch(() => caches.match('/Xux/index.html').then(r => r || caches.match('/Xux/')))
    );
    return;
  }

  // 静态资源：缓存优先
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r && r.status === 200 && r.type === 'basic') {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return r;
    }))
  );
});
