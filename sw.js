// Service worker de la ligue : rend le site installable et affiche les rappels.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Pickleball jeudi', {
    body: d.body || 'Confirme ta présence pour jeudi.',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    data: { url: d.url || './#presences' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  let url = e.notification.data && e.notification.data.url || './';
  // On joint le titre et le texte à l'adresse : l'application les affiche à l'ouverture, avec une animation selon l'occasion.
  try { const u = new URL(url, self.registration.scope); u.searchParams.set('n', JSON.stringify({ t: e.notification.title || '', b: e.notification.body || '' })); url = u.toString(); } catch (x) {}
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if ('navigate' in c) return c.navigate(url).then(w => (w || c).focus()).catch(() => self.clients.openWindow(url));
    }
    return self.clients.openWindow(url);
  }));
});

// Le téléphone renouvelle parfois son abonnement aux notifications. On réenregistre le nouveau tout de suite.
self.addEventListener('pushsubscriptionchange', e => {
  e.waitUntil((async () => {
    const VAPID = 'BCn_O8b4IIDGhoePWm5x6IMbdjBwN5kSnwRFwx_JWdUrPoKCd3dNoCWNQ6kgPPJVneW6otnCWyreZ4WTwQE0CAs';
    const k = VAPID.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - VAPID.length % 4) % 4);
    const key = Uint8Array.from(atob(k), c => c.charCodeAt(0));
    const sub = e.newSubscription || await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const c = await caches.open('pb-push'); const r = await c.match('info'); if (!r) return;
    const info = await r.json();
    await fetch('https://vggxacxynhcoivnjianm.supabase.co/rest/v1/rpc/save_push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable__B18jqGV1T3DIOVk_HVqzw_x7l0igGw' },
      body: JSON.stringify({ p_code: info.code, p_player: info.player, p_sub: sub.toJSON() })
    });
  })().catch(() => {}));
});
