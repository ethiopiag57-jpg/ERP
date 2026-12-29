/**
 * AppUpdateBanner — shows a dismissible hotel announcement/update notice.
 * Fetches from /api/v1/config/app-update/ — only renders if the admin
 * has set a message in System Settings > announcements > app_update_message.
 */
import { useEffect, useState } from 'react';
import { FaBell, FaTimes, FaInfoCircle, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';

interface UpdateData {
  message:    string;
  type:       'info' | 'warning' | 'success';
  updated_at: string | null;
}

const DISMISS_KEY = 'abh_banner_dismissed_at';

export default function AppUpdateBanner() {
  const [update,    setUpdate]    = useState<UpdateData | null>(null);
  const [visible,   setVisible]   = useState(false);

  useEffect(() => {
    fetch('/api/v1/config/app-update/')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data?.update?.message) return;
        // Don't re-show if dismissed in the last 24h for the same message
        try {
          const dismissed = localStorage.getItem(DISMISS_KEY);
          if (dismissed) {
            const { ts, msg } = JSON.parse(dismissed);
            const stale = Date.now() - ts > 24 * 60 * 60 * 1000;
            if (!stale && msg === data.update.message) return;
          }
        } catch { /* ignore */ }
        setUpdate(data.update);
        setVisible(true);
      })
      .catch(() => { /* silent — no banner if backend unreachable */ });
  }, []);

  const dismiss = () => {
    setVisible(false);
    if (update) {
      try { localStorage.setItem(DISMISS_KEY, JSON.stringify({ ts: Date.now(), msg: update.message })); }
      catch { /* ignore */ }
    }
  };

  if (!visible || !update) return null;

  const styles = {
    info:    { bg: 'bg-blue-600',   icon: FaInfoCircle,           text: 'text-white' },
    warning: { bg: 'bg-amber-500',  icon: FaExclamationTriangle,  text: 'text-white' },
    success: { bg: 'bg-emerald-600',icon: FaCheckCircle,          text: 'text-white' },
  }[update.type] ?? { bg: 'bg-accent', icon: FaBell, text: 'text-white' };

  const Icon = styles.icon;

  return (
    <div className={`${styles.bg} ${styles.text} relative z-50`}>
      <div className="container mx-auto max-w-7xl px-4 lg:px-0 py-2.5 flex items-center gap-3">
        <Icon className="text-sm shrink-0 opacity-90" />
        <p className="flex-1 text-xs font-tertiary tracking-[.5px] leading-snug">
          {update.message}
        </p>
        <button
          onClick={dismiss}
          aria-label="Dismiss"
          className="w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0 transition-colors">
          <FaTimes className="text-[9px]" />
        </button>
      </div>
    </div>
  );
}
