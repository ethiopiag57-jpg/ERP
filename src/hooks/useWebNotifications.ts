/**
 * useWebNotifications
 * ===================
 * Manages browser Web Notifications (Notification API + Service Worker).
 *
 * Usage:
 *   const { permission, requestPermission, notify } = useWebNotifications();
 *
 * - Registers /sw.js service worker on mount
 * - Asks user for permission once (stored in browser)
 * - notify(title, body, url) shows a native OS notification
 * - Works when tab is in background or minimised
 * - Clicking notification focuses the tab or opens the URL
 */
import { useState, useEffect, useCallback, useRef } from 'react';

export type NotifPermission = 'default' | 'granted' | 'denied';

export interface NotifyOptions {
  title:  string;
  body:   string;
  icon?:  string;
  tag?:   string;
  url?:   string;
}

export function useWebNotifications() {
  const [permission, setPermission] = useState<NotifPermission>('default');
  const swRef = useRef<ServiceWorkerRegistration | null>(null);

  /* Register service worker + read current permission */
  useEffect(() => {
    if (!('Notification' in window)) return;
    setPermission(Notification.permission as NotifPermission);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .then(reg => { swRef.current = reg; })
        .catch(() => { /* SW not critical — fallback to Notification API */ });
    }
  }, []);

  /* Request permission — call on first user interaction */
  const requestPermission = useCallback(async (): Promise<NotifPermission> => {
    if (!('Notification' in window)) return 'denied';
    if (Notification.permission === 'granted') {
      setPermission('granted');
      return 'granted';
    }
    const result = await Notification.requestPermission();
    setPermission(result as NotifPermission);
    return result as NotifPermission;
  }, []);

  /* Show a notification — uses SW if available, falls back to Notification API */
  const notify = useCallback(async (opts: NotifyOptions) => {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    // Don't notify if the tab is currently visible and focused
    if (document.visibilityState === 'visible' && document.hasFocus()) return;

    const icon = opts.icon ?? '/favicon.ico';
    const tag  = opts.tag  ?? 'bloom-chat';
    const url  = opts.url  ?? window.location.href;

    /* Try Service Worker path first (shows even when tab is closed) */
    if (swRef.current) {
      try {
        await swRef.current.showNotification(opts.title, {
          body:     opts.body,
          icon,
          badge:    '/favicon.ico',
          tag,
          renotify: true,
          data:     url,
        } as NotificationOptions);
        return;
      } catch { /* fall through to Notification API */ }
    }

    /* Fallback: plain Notification API */
    try {
      const n = new Notification(opts.title, {
        body: opts.body,
        icon,
        tag,
      });
      n.onclick = () => { window.focus(); n.close(); };
    } catch { /* ignore */ }
  }, []);

  return { permission, requestPermission, notify };
}
