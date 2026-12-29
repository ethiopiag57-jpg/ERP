/**
 * sw.js — Bloom Addis Hotel Service Worker
 * Handles background push notifications for the live chat.
 */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

/* Show notification when push event arrives */
self.addEventListener('push', event => {
  const data = event.data?.json() || {};
  const title = data.title || 'Bloom Addis Hotel';
  const options = {
    body:    data.body    || 'You have a new message.',
    icon:    data.icon    || '/favicon.ico',
    badge:   data.badge   || '/favicon.ico',
    tag:     data.tag     || 'chat-notification',
    renotify: true,
    data:    data.url     || '/',
    actions: data.actions || [],
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

/* Click on notification → focus or open the tab */
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = event.notification.data || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
      const match = clients.find(c => c.url.includes(self.location.origin));
      if (match) return match.focus();
      return self.clients.openWindow(url);
    })
  );
});

/* Receive a message from the page to show a local notification */
self.addEventListener('message', event => {
  if (event.data?.type === 'SHOW_NOTIFICATION') {
    const { title, body, icon, tag, url } = event.data;
    self.registration.showNotification(title || 'Bloom Addis Hotel', {
      body:     body     || '',
      icon:     icon     || '/favicon.ico',
      badge:    '/favicon.ico',
      tag:      tag      || 'chat',
      renotify: true,
      data:     url      || '/',
    });
  }
});
