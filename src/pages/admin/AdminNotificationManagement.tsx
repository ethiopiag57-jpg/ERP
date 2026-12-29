/**
 * Notification Center — live log of all system notifications.
 * Shows every event (bookings, contacts, reviews, warnings) with
 * email + Telegram delivery status. Supports quiet hours mode.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  FaBell, FaEnvelope, FaTelegram, FaTrash, FaSync,
  FaCheckCircle, FaTimesCircle, FaMoon, FaSun,
  FaFlask, FaFilter, FaExclamationTriangle,
  FaBed, FaSignInAlt, FaSignOutAlt, FaEnvelopeOpen,
  FaStar, FaInfoCircle,
} from 'react-icons/fa';
import * as api from '../../api';

// ── Types ─────────────────────────────────────────────────────────────────────
type NLog = api.ApiNotificationLog;
type NSettings = api.ApiNotificationSettings;

// ── Event type metadata ────────────────────────────────────────────────────────
const EVENT_META: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  booking_new:       { label: 'New Booking',    icon: FaBed,              color: 'text-blue-600  bg-blue-50   border-blue-200'  },
  booking_cancelled: { label: 'Cancelled',      icon: FaTimesCircle,      color: 'text-red-600   bg-red-50    border-red-200'   },
  booking_checkin:   { label: 'Check-In',       icon: FaSignInAlt,        color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  booking_checkout:  { label: 'Check-Out',      icon: FaSignOutAlt,       color: 'text-sky-600   bg-sky-50    border-sky-200'   },
  contact_new:       { label: 'Contact Msg',    icon: FaEnvelopeOpen,     color: 'text-violet-600 bg-violet-50 border-violet-200'},
  review_new:        { label: 'New Review',     icon: FaStar,             color: 'text-amber-600 bg-amber-50  border-amber-200' },
  low_inventory:     { label: 'Low Inventory',  icon: FaExclamationTriangle, color: 'text-orange-600 bg-orange-50 border-orange-200' },
  hr_leave_approved: { label: 'Leave Approved', icon: FaCheckCircle,      color: 'text-green-600 bg-green-50  border-green-200' },
  hr_leave_rejected: { label: 'Leave Rejected', icon: FaTimesCircle,      color: 'text-red-600   bg-red-50    border-red-200'   },
  hr_shift:          { label: 'Shift Assigned', icon: FaBell,             color: 'text-indigo-600 bg-indigo-50 border-indigo-200'},
  hr_payslip:        { label: 'Payslip Ready',  icon: FaEnvelope,         color: 'text-teal-600  bg-teal-50   border-teal-200'  },
  hr_attendance:     { label: 'Attendance',     icon: FaExclamationTriangle, color: 'text-yellow-700 bg-yellow-50 border-yellow-300' },
  hr_device:         { label: 'Fingerprint Dev',icon: FaInfoCircle,       color: 'text-rose-600  bg-rose-50   border-rose-200'  },
  hr_recruitment:    { label: 'Recruitment',    icon: FaInfoCircle,       color: 'text-purple-600 bg-purple-50 border-purple-200'},
  custom:            { label: 'System Alert',   icon: FaInfoCircle,       color: 'text-gray-600  bg-gray-50   border-gray-200'  },
};

// ── Delivery badge ─────────────────────────────────────────────────────────────
function DeliveryDot({ ok, error, title }: { ok: boolean; error: string; title: string }) {
  return (
    <span
      title={ok ? `${title}: sent` : `${title}: ${error || 'not sent'}`}
      className={`inline-block w-2.5 h-2.5 rounded-full ${ok ? 'bg-emerald-400' : 'bg-red-400'}`}
    />
  );
}

// ── Toggle switch ──────────────────────────────────────────────────────────────
function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-gray-100 last:border-0">
      <span className="text-sm text-gray-700">{label}</span>
      <button
        onClick={() => onChange(!on)}
        className={`relative w-11 h-6 rounded-full transition-colors ${on ? 'bg-accent' : 'bg-gray-300'}`}
      >
        <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function AdminNotificationManagement() {
  const [logs,     setLogs]     = useState<NLog[]>([]);
  const [settings, setSettings] = useState<NSettings | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [tab,      setTab]      = useState<'log' | 'settings'>('log');
  const [filter,   setFilter]   = useState<string>('all');
  const [testing,  setTesting]  = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [toast,    setToast]    = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadLogs = useCallback(() => {
    setLoading(true);
    api.fetchNotifications(filter === 'all' ? undefined : filter)
      .then(d => setLogs(d.results))
      .catch(() => showToast('Failed to load notifications'))
      .finally(() => setLoading(false));
  }, [filter]);

  const loadSettings = useCallback(() => {
    api.fetchNotificationSettings()
      .then(setSettings)
      .catch(() => {});
  }, []);

  useEffect(() => { loadLogs();    }, [loadLogs]);
  useEffect(() => { loadSettings();}, [loadSettings]);

  const doSaveSettings = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const updated = await api.saveNotificationSettings({
        quiet_mode:        settings.quiet_mode,
        quiet_hours_start: settings.quiet_hours_start,
        quiet_hours_end:   settings.quiet_hours_end,
      });
      setSettings(updated);
      showToast('Settings saved ✓');
    } catch { showToast('Failed to save'); }
    finally { setSaving(false); }
  };

  const doTest = async () => {
    setTesting(true);
    try {
      await api.sendTestNotification();
      showToast('Test notification sent — check email + Telegram ✓');
      setTimeout(loadLogs, 2000);
    } catch { showToast('Test failed — check server logs'); }
    finally { setTesting(false); }
  };

  const doDelete = async (id: number) => {
    try {
      await api.deleteNotification(id);
      setLogs(ls => ls.filter(l => l.id !== id));
    } catch { showToast('Delete failed'); }
  };

  const doClearAll = async () => {
    if (!confirm('Clear all notification logs?')) return;
    try {
      await api.clearAllNotifications();
      setLogs([]);
      showToast('All logs cleared');
    } catch { showToast('Failed to clear'); }
  };

  const newCount  = logs.filter(l => !l.email_sent && !l.telegram_sent && !l.suppressed).length;
  const failCount = logs.filter(l => (l.email_error || l.telegram_error) && !l.suppressed).length;

  const EVENT_FILTERS = [
    { id: 'all',               label: 'All' },
    { id: 'booking_new',       label: '📅 Bookings'   },
    { id: 'booking_checkin',   label: '✅ Check-Ins'  },
    { id: 'booking_checkout',  label: '🚪 Check-Outs' },
    { id: 'booking_cancelled', label: '❌ Cancelled'  },
    { id: 'contact_new',       label: '📬 Contacts'   },
    { id: 'review_new',        label: '⭐ Reviews'    },
    { id: 'low_inventory',     label: '⚠️ Warnings'   },
    { id: 'hr_leave_approved', label: '✅ Leave'      },
    { id: 'hr_shift',          label: '📋 Shifts'     },
    { id: 'hr_payslip',        label: '💰 Payslips'   },
    { id: 'hr_attendance',     label: '⏰ Attendance'  },
    { id: 'hr_device',         label: '🖥️ Devices'    },
    { id: 'hr_recruitment',    label: '👥 Recruitment' },
    { id: 'custom',            label: '🔔 Custom'     },
  ];

  return (
    <div className="relative">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-gray-900 text-white text-sm px-4 py-3 rounded-xl shadow-xl">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="font-primary text-3xl">Notification Center</h2>
            {newCount > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {newCount} failed
              </span>
            )}
            {settings?.quiet_mode && (
              <span className="flex items-center gap-1 bg-indigo-100 text-indigo-700 text-xs font-bold px-2 py-0.5 rounded-full">
                <FaMoon className="text-[10px]" /> Quiet Mode ON
              </span>
            )}
          </div>
          <p className="text-gray-400 text-sm mt-0.5">
            All system notifications — email + Telegram sent automatically
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button onClick={doTest} disabled={testing}
            className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors disabled:opacity-50">
            <FaFlask className={testing ? 'animate-spin' : ''} />
            {testing ? 'Sending…' : 'Send Test'}
          </button>
          <button onClick={loadLogs}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-600 hover:text-accent hover:border-accent text-xs font-bold uppercase tracking-wider rounded-lg transition-colors">
            <FaSync className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total Events', value: logs.length,  color: 'bg-slate-50   border-slate-200  text-slate-700'   },
          { label: 'Email Sent',   value: logs.filter(l => l.email_sent).length,    color: 'bg-amber-50  border-amber-200  text-amber-700'   },
          { label: 'Telegram Sent',value: logs.filter(l => l.telegram_sent).length, color: 'bg-sky-50    border-sky-200    text-sky-700'     },
          { label: 'Failed / Suppressed', value: failCount + logs.filter(l => l.suppressed).length, color: 'bg-red-50 border-red-200 text-red-700' },
        ].map(s => (
          <div key={s.label} className={`p-4 border rounded-xl ${s.color}`}>
            <p className="font-primary text-2xl leading-none">{s.value}</p>
            <p className="text-xs font-tertiary uppercase tracking-wider mt-1 opacity-70">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit mb-5">
        {(['log', 'settings'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${tab === t ? 'bg-white shadow text-accent' : 'text-gray-400 hover:text-gray-600'}`}>
            {t === 'log' ? '📋 Log' : '⚙️ Settings'}
          </button>
        ))}
      </div>

      {/* ── LOG TAB ── */}
      {tab === 'log' && (
        <div>
          {/* Filter bar */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            {EVENT_FILTERS.map(f => (
              <button key={f.id} onClick={() => setFilter(f.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${filter === f.id ? 'bg-accent text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                {f.label}
              </button>
            ))}
            {logs.length > 0 && (
              <button onClick={doClearAll}
                className="ml-auto px-3 py-1.5 rounded-full text-xs font-bold text-red-400 hover:text-red-600 hover:bg-red-50 transition-all">
                <FaTrash className="inline mr-1 text-[10px]" /> Clear All
              </button>
            )}
          </div>

          {/* Log list */}
          {loading && <div className="py-12 text-center text-gray-400">Loading…</div>}
          {!loading && logs.length === 0 && (
            <div className="py-16 text-center text-gray-300">
              <FaBell className="text-5xl mx-auto mb-3" />
              <p className="text-sm">No notifications yet</p>
            </div>
          )}

          <div className="space-y-2">
            {logs.map(log => {
              const meta = EVENT_META[log.event_type] ?? EVENT_META.custom;
              const Icon = meta.icon;
              const [colorText, colorBg, colorBorder] = meta.color.split(' ');
              return (
                <div key={log.id}
                  className={`flex items-start gap-3 p-4 rounded-xl border ${colorBg} ${colorBorder} hover:shadow-sm transition-shadow`}>

                  {/* Icon */}
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${colorBg}`}>
                    <Icon className={`text-base ${colorText}`} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm font-semibold ${colorText}`}>{log.title}</p>
                      <span className="text-[10px] text-gray-400 whitespace-nowrap shrink-0">
                        {new Date(log.created_at).toLocaleString('en-GB', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2 whitespace-pre-wrap">
                      {log.body.replace(/<[^>]+>/g, '').slice(0, 160)}
                    </p>

                    {/* Delivery status */}
                    <div className="flex items-center gap-3 mt-2">
                      {/* Email */}
                      <div className="flex items-center gap-1 text-[11px] text-gray-500">
                        <FaEnvelope className="text-[10px]" />
                        <DeliveryDot ok={log.email_sent} error={log.email_error} title="Email" />
                        <span>{log.email_sent ? 'Sent' : log.email_error ? 'Failed' : '—'}</span>
                      </div>
                      {/* Telegram */}
                      <div className="flex items-center gap-1 text-[11px] text-gray-500">
                        <FaTelegram className="text-[10px]" />
                        <DeliveryDot ok={log.telegram_sent} error={log.telegram_error} title="Telegram" />
                        <span>{log.telegram_sent ? 'Sent' : log.telegram_error ? 'Failed' : '—'}</span>
                      </div>
                      {log.suppressed && (
                        <span className="flex items-center gap-1 text-[11px] text-indigo-500">
                          <FaMoon className="text-[10px]" /> Suppressed (quiet hours)
                        </span>
                      )}
                      {(log.email_error && !log.email_sent) && (
                        <span className="text-[10px] text-red-400 truncate max-w-xs">
                          ✉ {log.email_error.slice(0, 60)}
                        </span>
                      )}
                      {(log.telegram_error && !log.telegram_sent) && (
                        <span className="text-[10px] text-red-400 truncate max-w-xs">
                          📨 {log.telegram_error.slice(0, 60)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Delete */}
                  <button onClick={() => doDelete(log.id)}
                    className="text-gray-300 hover:text-red-400 transition-colors shrink-0">
                    <FaTrash className="text-xs" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── SETTINGS TAB ── */}
      {tab === 'settings' && settings && (
        <div className="space-y-6 max-w-2xl">

          {/* Channels status */}
          <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-6">
            <h3 className="font-primary text-lg mb-4">Delivery Channels</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-3 rounded-xl border border-gray-100 bg-gray-50">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${settings.email_enabled ? 'bg-amber-100' : 'bg-gray-200'}`}>
                  <FaEnvelope className={settings.email_enabled ? 'text-amber-600' : 'text-gray-400'} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">Email Notifications</p>
                  <p className="text-xs text-gray-400">{settings.staff_email || 'Not configured'}</p>
                </div>
                <span className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${settings.email_enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                  {settings.email_enabled ? '✓ Active' : '✗ Off'}
                </span>
              </div>

              <div className="flex items-center gap-4 p-3 rounded-xl border border-gray-100 bg-gray-50">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${settings.telegram_enabled ? 'bg-sky-100' : 'bg-gray-200'}`}>
                  <FaTelegram className={settings.telegram_enabled ? 'text-sky-600' : 'text-gray-400'} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">Telegram Bot</p>
                  <p className="text-xs text-gray-400">Chat ID: {settings.admin_chat_id || 'Not set'}</p>
                </div>
                <span className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${settings.telegram_enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                  {settings.telegram_enabled ? '✓ Active' : '✗ Off'}
                </span>
              </div>
            </div>
          </div>

          {/* Quiet hours */}
          <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <FaMoon className="text-indigo-500" />
              <h3 className="font-primary text-lg">Quiet Hours / Warning Mode</h3>
            </div>
            <p className="text-sm text-gray-500 mb-5">
              When quiet mode is on, non-urgent notifications (bookings, reviews) are suppressed between the set hours. Urgent alerts (contacts, low inventory) always go through.
            </p>

            <Toggle
              label="Enable Quiet Hours Mode"
              on={settings.quiet_mode}
              onChange={v => setSettings(s => s ? { ...s, quiet_mode: v } : s)}
            />

            {settings.quiet_mode && (
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-tertiary uppercase tracking-wider text-gray-400 mb-1.5">
                    Quiet From
                  </label>
                  <select
                    value={settings.quiet_hours_start}
                    onChange={e => setSettings(s => s ? { ...s, quiet_hours_start: +e.target.value } : s)}
                    className="w-full border border-gray-200 px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-accent"
                  >
                    {Array.from({ length: 24 }, (_, i) => (
                      <option key={i} value={i}>{String(i).padStart(2,'0')}:00</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-tertiary uppercase tracking-wider text-gray-400 mb-1.5">
                    Quiet Until
                  </label>
                  <select
                    value={settings.quiet_hours_end}
                    onChange={e => setSettings(s => s ? { ...s, quiet_hours_end: +e.target.value } : s)}
                    className="w-full border border-gray-200 px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-accent"
                  >
                    {Array.from({ length: 24 }, (_, i) => (
                      <option key={i} value={i}>{String(i).padStart(2,'0')}:00</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Save + Test */}
          <div className="flex gap-3">
            <button onClick={doSaveSettings} disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 bg-accent hover:bg-accent-hover text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors disabled:opacity-50">
              {saving ? 'Saving…' : '✓ Save Settings'}
            </button>
            <button onClick={doTest} disabled={testing}
              className="flex items-center gap-2 px-6 py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors disabled:opacity-50">
              <FaFlask className={testing ? 'animate-spin' : ''} />
              {testing ? 'Sending…' : 'Send Test Notification'}
            </button>
          </div>

          {/* Events that trigger notifications */}
          <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-6">
            <h3 className="font-primary text-lg mb-4">Auto-Notification Events</h3>
            <div className="space-y-2">
              {[
                { icon: '📅', label: 'New Booking',           channels: 'Email + Telegram', urgent: false },
                { icon: '❌', label: 'Booking Cancelled',     channels: 'Email + Telegram', urgent: false },
                { icon: '✅', label: 'Guest Check-In',        channels: 'Email + Telegram', urgent: false },
                { icon: '🚪', label: 'Guest Check-Out',       channels: 'Email + Telegram', urgent: false },
                { icon: '📬', label: 'Contact Message',       channels: 'Email + Telegram', urgent: true  },
                { icon: '⭐', label: 'New Review',            channels: 'Email + Telegram', urgent: false },
                { icon: '⚠️', label: 'Low Inventory',        channels: 'Email + Telegram', urgent: true  },
                { icon: '✅', label: 'Leave Approved',        channels: 'Email + Telegram', urgent: false },
                { icon: '❌', label: 'Leave Rejected',        channels: 'Email + Telegram', urgent: false },
                { icon: '📋', label: 'Shift Assigned',        channels: 'Email + Telegram', urgent: false },
                { icon: '💰', label: 'Payslip Generated',     channels: 'Email + Telegram', urgent: false },
                { icon: '⏰', label: 'Late Arrival',          channels: 'Email + Telegram', urgent: true  },
                { icon: '🚫', label: 'Employee Absent',       channels: 'Email + Telegram', urgent: true  },
                { icon: '📆', label: 'Half Day',              channels: 'Email + Telegram', urgent: false },
                { icon: '🖥️', label: 'Device Offline',       channels: 'Email + Telegram', urgent: true  },
                { icon: '🔄', label: 'Device Synced',         channels: 'Email + Telegram', urgent: false },
                { icon: '👥', label: 'Recruitment Update',    channels: 'Email + Telegram', urgent: false },
              ].map(ev => (
                <div key={ev.label}
                  className="flex items-center justify-between p-3 rounded-lg border border-gray-100 bg-gray-50 text-sm">
                  <span>{ev.icon} {ev.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">{ev.channels}</span>
                    {ev.urgent && (
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-full">
                        Always
                      </span>
                    )}
                    <FaCheckCircle className="text-emerald-500 text-sm" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
