/**
 * Room Service — active room orders with real-time alerts, delivery tracking, and tray collection.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { FaSync, FaHotel, FaCheck, FaClock, FaUtensils, FaBell, FaTimes } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

function playOrderChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14, ctx.currentTime + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.12 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.12);
      osc.stop(ctx.currentTime + i * 0.12 + 0.36);
    });
  } catch { /* ignore audio restriction */ }
}

interface OrderItem { id: number; item_name: string; quantity: number; subtotal: string; notes: string; }
interface Order {
  id: number;
  room_number: string;
  customer_name: string;
  folio_number: string;
  total: string;
  delivery_status: string;
  requested_delivery_time: string | null;
  created_at: string;
  items: OrderItem[];
  notes: string;
}

const DS_META: Record<string, { label: string; dot: string; badge: string; step: number; next?: string; nextLabel?: string }> = {
  ordered:          { label: 'Ordered',          dot: 'bg-blue-500',    badge: 'bg-blue-50 text-blue-700 border-blue-200',       step: 1, next: 'preparing',        nextLabel: 'Accept & Prepare' },
  preparing:        { label: 'Preparing',        dot: 'bg-orange-500',  badge: 'bg-orange-50 text-orange-700 border-orange-200', step: 2, next: 'out_for_delivery', nextLabel: 'Out for Delivery' },
  out_for_delivery: { label: 'Out for Delivery', dot: 'bg-purple-500',  badge: 'bg-purple-50 text-purple-700 border-purple-200', step: 3, next: 'delivered',        nextLabel: 'Mark Delivered' },
  delivered:        { label: 'Delivered',        dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', step: 4 },
};

function elapsed(dt: string) {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(dt).getTime()) / 60000));
  return mins < 60 ? `${mins}m ago` : `${Math.floor(mins / 60)}h ${mins % 60}m ago`;
}

export default function RoomServicePage() {
  const [orders,     setOrders]     = useState<Order[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [filter,     setFilter]     = useState<'all' | 'ordered' | 'preparing' | 'out_for_delivery'>('all');
  const [collecting, setCollecting] = useState<number | null>(null);
  const [newAlerts,  setNewAlerts]  = useState<Order[]>([]);
  const [notifPerm,  setNotifPerm]  = useState<NotificationPermission>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'denied'
  );
  const seenIdsRef = useRef<Set<number> | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`${BASE}/restaurant/room-service/`, { headers: authHdr() });
      const d = await r.json();
      const list: Order[] = Array.isArray(d) ? d : (d.results ?? []);
      setOrders(list);

      if (seenIdsRef.current === null) {
        seenIdsRef.current = new Set(list.map(o => o.id));
      } else {
        const fresh = list.filter(o => !seenIdsRef.current!.has(o.id));
        if (fresh.length > 0) {
          fresh.forEach(o => seenIdsRef.current!.add(o.id));
          setNewAlerts(prev => [...fresh, ...prev]);
          playOrderChime();
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            fresh.forEach(o => {
              new Notification(`Room ${o.room_number} · New Order #${o.id}`, {
                body: o.items.length > 0
                  ? o.items.map(it => `${it.quantity}× ${it.item_name}`).join(', ')
                  : (o.notes || 'Guest requested assistance'),
              });
            });
          }
        }
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 4000);
    return () => clearInterval(id);
  }, [load]);

  const enableNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
  };

  const advanceDelivery = async (order: Order) => {
    const meta = DS_META[order.delivery_status];
    if (!meta?.next) return;
    await fetch(`${BASE}/restaurant/orders/${order.id}/`, {
      method: 'PATCH',
      headers: authHdr(),
      body: JSON.stringify({ delivery_status: meta.next }),
    });
    setNewAlerts(prev => prev.filter(a => a.id !== order.id));
    load();
  };

  const collectTray = async (orderId: number) => {
    setCollecting(orderId);
    await fetch(`${BASE}/restaurant/tray-collections/`, {
      method: 'POST',
      headers: authHdr(),
      body: JSON.stringify({ order: orderId, collected_at: new Date().toISOString() }),
    });
    setCollecting(null);
    load();
  };

  const counts = {
    all:              orders.length,
    ordered:          orders.filter(o => (o.delivery_status || 'ordered') === 'ordered').length,
    preparing:        orders.filter(o => o.delivery_status === 'preparing').length,
    out_for_delivery: orders.filter(o => o.delivery_status === 'out_for_delivery').length,
  };

  const filtered = filter === 'all'
    ? orders
    : orders.filter(o => (o.delivery_status || 'ordered') === filter);

  return (
    <div className="space-y-4">
      {/* Unified Compact Header */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-primary text-2xl text-gray-900 leading-none">Room Service</h1>

          <div className="inline-flex flex-wrap items-center gap-1 bg-gray-100/90 p-1 rounded-xl">
            {([
              { key: 'all',              label: 'All',        dot: 'bg-gray-500' },
              { key: 'ordered',          label: 'Ordered',    dot: 'bg-blue-500' },
              { key: 'preparing',        label: 'Preparing',  dot: 'bg-orange-500' },
              { key: 'out_for_delivery', label: 'Delivering', dot: 'bg-purple-500' },
            ] as const).map(tab => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    active ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${tab.dot}`} />
                  <span>{tab.label}</span>
                  <span className={`text-[11px] font-semibold px-1 rounded ${active ? 'bg-gray-100 text-gray-900' : 'text-gray-400'}`}>
                    {counts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {notifPerm === 'default' && (
            <button
              type="button"
              onClick={enableNotifications}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full hover:bg-amber-100 transition-colors"
            >
              <FaBell className="text-[10px]" /> Enable Alerts
            </button>
          )}
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live · 4s
          </span>
          <button
            onClick={load}
            title="Refresh"
            className="w-9 h-9 inline-flex items-center justify-center border border-gray-200 text-gray-500 hover:text-accent hover:border-gray-300 rounded-xl transition-colors"
          >
            <FaSync className={`text-xs ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Real-time New Order Notification Banner */}
      {newAlerts.length > 0 && (
        <div className="space-y-2">
          {newAlerts.map(alert => (
            <div key={alert.id} className="bg-gray-900 text-white rounded-2xl px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3 border border-amber-400/40">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0 animate-bounce">
                  <FaBell className="text-sm" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                    New Room Service Order · Room {alert.room_number}
                  </p>
                  <p className="text-xs text-white/85 truncate">
                    Order #{alert.id} · ${parseFloat(alert.total).toFixed(2)} — {alert.items.length > 0 ? alert.items.map(i => `${i.quantity}× ${i.item_name}`).join(', ') : (alert.notes || 'Assistance requested')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => advanceDelivery(alert)}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors"
                >
                  ✓ Accept &amp; Prepare
                </button>
                <button
                  type="button"
                  onClick={() => setNewAlerts(prev => prev.filter(a => a.id !== alert.id))}
                  className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/70"
                  title="Dismiss"
                >
                  <FaTimes className="text-xs" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="h-52 bg-gray-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-200/80 shadow-sm gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-300">
            <FaHotel className="text-2xl" />
          </div>
          <p className="text-gray-500 font-medium text-sm">
            {orders.length === 0 ? 'No active room service orders' : 'No orders match this status'}
          </p>
          <p className="text-gray-400 text-xs">Orders placed from Room QR codes appear here automatically.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(o => {
            const meta = DS_META[o.delivery_status] ?? DS_META.ordered;
            return (
              <div key={o.id} className="bg-white rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden">
                {/* Card Header */}
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-2 bg-gray-50/60">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-gray-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                      {o.room_number || '—'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm text-gray-900 truncate">Room {o.room_number || 'Unknown'}</span>
                        <span className="text-[11px] text-gray-400">#{o.id}</span>
                      </div>
                      <p className="text-[11px] text-gray-400 flex items-center gap-1 truncate">
                        <FaClock className="text-[9px]" /> {elapsed(o.created_at)}
                        {o.customer_name && ` · ${o.customer_name}`}
                      </p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border shrink-0 ${meta.badge}`}>
                    {meta.label}
                  </span>
                </div>

                {/* Progress Stepper */}
                <div className="px-4 pt-3 pb-1">
                  <div className="grid grid-cols-3 gap-1.5">
                    {[1, 2, 3].map(s => (
                      <div key={s} className={`h-1 rounded-full transition-colors ${meta.step >= s ? 'bg-accent' : 'bg-gray-200'}`} />
                    ))}
                  </div>
                </div>

                {/* Items */}
                <div className="px-4 py-3 flex-1 space-y-2">
                  {o.items.length === 0 ? (
                    <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200/70 rounded-xl px-3 py-2">
                      <FaUtensils className="text-[10px] shrink-0" />
                      <span>{o.notes || 'Guest requested assistance'}</span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {o.items.map(item => (
                        <div key={item.id} className="flex items-start justify-between gap-2 text-xs">
                          <div className="flex items-start gap-2 min-w-0">
                            <span className="w-5 h-5 rounded-md bg-gray-100 text-gray-700 font-bold flex items-center justify-center text-[10px] shrink-0">
                              {item.quantity}
                            </span>
                            <div className="min-w-0">
                              <p className="font-medium text-gray-800 truncate">{item.item_name}</p>
                              {item.notes && <p className="text-[10px] text-gray-400 truncate">{item.notes}</p>}
                            </div>
                          </div>
                          <span className="text-gray-500 font-medium shrink-0">${parseFloat(item.subtotal).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {o.items.length > 0 && o.notes && (
                    <p className="text-[11px] text-amber-700 bg-amber-50/70 rounded-lg px-2.5 py-1.5">💬 {o.notes}</p>
                  )}
                  {o.folio_number && (
                    <span className="inline-block text-[10px] bg-amber-50 text-amber-700 border border-amber-200/70 px-2 py-0.5 rounded-full font-medium">
                      Room Charge · {o.folio_number}
                    </span>
                  )}
                </div>

                {/* Card Footer */}
                <div className="px-4 py-3 border-t border-gray-100 bg-gray-50/40 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase tracking-wider">Total</p>
                    <p className="font-bold text-gray-900 text-base leading-none">${parseFloat(o.total).toFixed(2)}</p>
                  </div>

                  {meta.next && (
                    <button
                      onClick={() => advanceDelivery(o)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold shadow-sm hover:opacity-95 transition-all"
                      style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c060)' }}
                    >
                      <FaCheck className="text-[10px]" /> {meta.nextLabel}
                    </button>
                  )}
                  {o.delivery_status === 'delivered' && (
                    <button
                      onClick={() => collectTray(o.id)}
                      disabled={collecting === o.id}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 transition-colors disabled:opacity-50"
                    >
                      {collecting === o.id ? '…' : '🍽️ Collect Tray'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}


