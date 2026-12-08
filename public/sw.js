/* S5 PR 2 (Web Push): chỉ nhận tin đẩy và mở trang khi bấm — KHÔNG có `fetch`, không giữ bản nhớ trang. Tin = { title, body, url } từ server/src/platform/dayTin.ts. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { /* tin hỏng: vẫn phải hiện một thông báo (userVisibleOnly) */ }
  e.waitUntil(self.registration.showNotification(d.title || 'PISA', { body: d.body || '', data: { url: d.url || '/' } }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin);
  if (url.origin !== self.location.origin) return;   // chỉ mở trang của PISA
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (ds) => {
    const tab = ds.find((w) => new URL(w.url).origin === url.origin);
    if (tab) {
      try { await tab.focus(); await tab.navigate(url.href); return; } catch { /* tab chưa thuộc sw này: mở tab mới */ }
    }
    await self.clients.openWindow(url.href);
  }));
});
