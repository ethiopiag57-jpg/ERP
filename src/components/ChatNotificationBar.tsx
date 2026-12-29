/**
 * ChatNotificationBar
 * ===================
 * A slim notification bar that slides down from the top of the admin content
 * when a new guest chat message arrives. No popup, no modal, no forced focus.
 *
 * Behaviour:
 *  - Shows for 8 seconds then auto-dismisses
 *  - Clicking "View" navigates to /admin/live-support
 *  - Clicking ✕ dismisses immediately
 *  - Multiple messages in quick succession show the latest one
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaComments, FaTimes, FaArrowRight } from 'react-icons/fa';
import { useChat } from '../context/ChatContext';
import { useWebNotifications } from '../hooks/useWebNotifications';

export default function ChatNotificationBar() {
  const { sessions, totalUnread } = useChat();
  const navigate = useNavigate();
  const { permission, requestPermission, notify } = useWebNotifications();

  const [visible,       setVisible]       = useState(false);
  const [notifText,     setNotifText]     = useState('');
  const [guestName,     setGuestName]     = useState('');
  const [sessionId,     setSessionId]     = useState('');
  const [showBanner,    setShowBanner]    = useState(
    () => !sessionStorage.getItem('notif_banner_dismissed') && !sessionStorage.getItem('notif_banner_done')
  );

  const prevUnread  = useRef(0);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* watch for new unread guest messages across all sessions */
  useEffect(() => {
    if (totalUnread <= prevUnread.current) {
      prevUnread.current = totalUnread;
      return;
    }
    prevUnread.current = totalUnread;

    // Find the session with the newest unread guest message
    let latestMsg: { text: string; guestName: string; sessionId: string } | null = null;
    for (const s of sessions) {
      const unreadGuest = s.messages.filter(m => m.from === 'guest' && !m.read);
      if (unreadGuest.length > 0) {
        const last = unreadGuest[unreadGuest.length - 1];
        latestMsg = { text: last.text, guestName: s.guestName, sessionId: s.id };
        break;
      }
    }
    if (!latestMsg) return;

    setNotifText(latestMsg.text.slice(0, 90) + (latestMsg.text.length > 90 ? '…' : ''));
    setGuestName(latestMsg.guestName);
    setSessionId(latestMsg.sessionId);
    setVisible(true);

    if (dismissTimer.current) clearTimeout(dismissTimer.current);
    dismissTimer.current = setTimeout(() => setVisible(false), 8000);

    // Fire OS web notification so staff sees it even if tab is not in focus
    if (permission === 'default') {
      requestPermission().then(p => {
        if (p === 'granted') {
          notify({
            title: `💬 New Guest Message`,
            body:  `${latestMsg!.guestName}: ${latestMsg!.text.slice(0, 80)}`,
            icon:  '/favicon.ico',
            tag:   'admin-guest-message',
            url:   `${window.location.origin}/admin/live-support`,
          });
        }
      });
    } else {
      notify({
        title: `💬 New Guest Message`,
        body:  `${latestMsg.guestName}: ${latestMsg.text.slice(0, 80)}`,
        icon:  '/favicon.ico',
        tag:   'admin-guest-message',
        url:   `${window.location.origin}/admin/live-support`,
      });
    }
  }, [totalUnread, sessions, permission, notify, requestPermission]);

  const dismiss = useCallback(() => {
    setVisible(false);
    if (dismissTimer.current) clearTimeout(dismissTimer.current);
  }, []);

  const viewChat = useCallback(() => {
    dismiss();
    navigate('/admin/live-support');
  }, [dismiss, navigate, sessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!visible && permission !== 'default') return null;

  /* Show a one-time "Enable Notifications" prompt if permission not yet granted */
  if (permission === 'default' && !visible && showBanner) {
    return (
      <div className="animate-reveal-up mx-auto max-w-2xl mb-4">
        <div className="flex items-center gap-3 bg-blue-600 text-white
          px-4 py-3 rounded-xl shadow-lg">
          <span className="text-xl shrink-0">🔔</span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold leading-tight">Enable desktop notifications</p>
            <p className="text-[10px] text-white/70 mt-0.5">
              Get notified when guests send a message, even when this tab is minimised.
            </p>
          </div>
          <button
            onClick={() => {
              sessionStorage.setItem('notif_banner_done', '1');
              setShowBanner(false);
              requestPermission();
            }}
            className="shrink-0 px-3 py-1.5 bg-white text-blue-600 text-[10px] font-bold
              uppercase tracking-[2px] rounded-lg hover:bg-blue-50 transition-colors whitespace-nowrap">
            Allow
          </button>
          <button
            onClick={() => {
              sessionStorage.setItem('notif_banner_dismissed', '1');
              setShowBanner(false);
            }}
            className="w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0">
            <FaTimes className="text-[9px]" />
          </button>
        </div>
      </div>
    );
  }

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-reveal-up mx-auto max-w-2xl mb-4"
    >
      <div className="flex items-center gap-3 bg-primary text-white
        px-4 py-3 rounded-xl shadow-lg border border-white/10">

        {/* icon */}
        <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center shrink-0">
          <FaComments className="text-white text-xs" />
        </div>

        {/* text */}
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-white/50 mb-0.5">
            New message from <span className="text-accent font-bold">{guestName}</span>
          </p>
          <p className="text-xs text-white/90 leading-tight truncate">{notifText}</p>
        </div>

        {/* actions */}
        <button
          onClick={viewChat}
          className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[2px]
            px-3 py-1.5 bg-accent rounded-lg hover:bg-accent-hover transition-colors
            shrink-0 whitespace-nowrap">
          View <FaArrowRight className="text-[8px]" />
        </button>
        <button
          onClick={dismiss}
          aria-label="Dismiss notification"
          className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20
            flex items-center justify-center transition-colors shrink-0">
          <FaTimes className="text-[9px]" />
        </button>
      </div>
    </div>
  );
}
