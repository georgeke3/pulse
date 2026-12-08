// Imported into the generated service worker: shows the reminder and sets the icon's number.
self.addEventListener('push', event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { /* show the default */ }
  event.waitUntil(Promise.all([
    // iOS withdraws permission from pushes that show nothing, so always show one
    self.registration.showNotification(d.title || 'Omokage', { body: d.body || '', tag: 'omokage-daily', icon: 'pwa-192x192.png' }),
    typeof d.count === 'number' && self.navigator.setAppBadge
      ? (d.count ? self.navigator.setAppBadge(d.count) : self.navigator.clearAppBadge()).catch(() => undefined)
      : undefined,
  ]));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then(list => (list[0] ? list[0].focus() : self.clients.openWindow(self.registration.scope))));
});
