// push-handler.js

// 1. Forza l'attivazione immediata del Service Worker ignorando lo stato di attesa
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

// 2. Prende subito il controllo di tutti i client aperti nello scope (fondamentale per iOS)
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// 3. Gestione della ricezione delle notifiche push
self.addEventListener('push', (event) => {
  const basePath = '/';

  let data = {
    title: 'Notifica Orario',
    body: 'Ci sono novità disponibili.',
    icon: `${basePath}logo192.png`,
    badge: `${basePath}logo192.png`,
    url: basePath
  };

  if (event.data) {
    try {
      const payload = event.data.json();
      data = Object.assign({}, data, payload);
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: data.icon,
    badge: data.badge,
    data: {
      url: data.url
    }
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// 4. Gestione del click sulla notifica
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetPath = event.notification.data?.url || '/';
  const fullTargetUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Se c'è già una scheda o istanza aperta, portala in primo piano
      for (const client of clientList) {
        if (client.url === fullTargetUrl && 'focus' in client) {
          return client.focus();
        }
      }
      // Altrimenti apri la finestra
      if (self.clients.openWindow) {
        return self.clients.openWindow(fullTargetUrl);
      }
    })
  );
});