/**
 * Order Tracking — Kanban board: New → Preparing → Ready → Served.
 * Auto-polls every 10 seconds.
 */
import { useState, useEffect, useCallback } from 'react';
import { FaSync, FaFlag } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface Order { id:number; order_type:string; table_number:number|null; room_number:string; zone_identifier:string; customer_name:string; total:string; status:string; is_priority:boolean; created_at:string; items:{quantity:number}[]; outlet_name:string; }

const COLUMNS = [
  { key: 'new',       label: 'New',       colour: 'border-blue-400',    bg: 'bg-blue-50',    dot: 'bg-blue-500'    },
  { key: 'preparing', label: 'Preparing', colour: 'border-orange-400',  bg: 'bg-orange-50',  dot: 'bg-orange-500'  },
  { key: 'ready',     label: 'Ready',     colour: 'border-emerald-400', bg: 'bg-emerald-50', dot: 'bg-emerald-500' },
  { key: 'served',    label: 'Served',    colour: 'border-purple-400',  bg: 'bg-purple-50',  dot: 'bg-purple-500'  },
];

const TRANSITIONS: Record<string,string> = { new:'pending', preparing:'ready', ready:'served', served:'paid' };
const ORDER_TYPE_ICONS: Record<string,string> = { dine_in:'🪑', takeaway:'🥡', room_service:'🛎️', pool_service:'🏊', banquet:'🎉' };

function elapsed(created_at: string) {
  const mins = Math.floor((Date.now() - new Date(created_at).getTime()) / 60000);
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins/60)}h ${mins%60}m`;
}

export default function OrderTrackingPage() {
  const [orders,  setOrders]  = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`${BASE}/restaurant/orders/?status=new,preparing,ready,served`, { headers: authHdr() });
      // Backend may not support comma-separated status — load all active
      const r2 = await fetch(`${BASE}/restaurant/orders/`, { headers: authHdr() });
      const d = await r2.json();
      const all = Array.isArray(d) ? d : (d.results ?? []);
      setOrders(all.filter((o:Order) => ['new','pending','preparing','ready','served'].includes(o.status)));
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); const id = setInterval(load, 10000); return () => clearInterval(id); }, [load]);

  const advance = async (order: Order) => {
    const next = TRANSITIONS[order.status];
    if (!next) return;
    await fetch(`${BASE}/restaurant/orders/${order.id}/`, { method:'PATCH', headers: authHdr(), body: JSON.stringify({ status: next }) });
    load();
  };

  const togglePriority = async (order: Order) => {
    await fetch(`${BASE}/restaurant/orders/${order.id}/`, { method:'PATCH', headers: authHdr(), body: JSON.stringify({ is_priority: !order.is_priority }) });
    load();
  };

  const colOrders = (colKey: string) =>
    orders.filter(o => colKey === 'new' ? ['new','pending'].includes(o.status) : o.status === colKey);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-primary text-3xl text-gray-900">Order Tracking</h1>
          <p className="text-gray-400 text-sm mt-1">Live Kanban — auto-updates every 10s</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 text-gray-400 hover:text-gray-600 text-xs font-tertiary uppercase tracking-[2px]">
          <FaSync className={loading?'animate-spin':''}/> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {COLUMNS.map(col => {
          const colOrds = colOrders(col.key);
          return (
            <div key={col.key} className={`rounded-2xl border-2 ${col.colour} bg-white overflow-hidden`}>
              <div className={`flex items-center justify-between px-4 py-3 ${col.bg} border-b ${col.colour}`}>
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${col.dot}`}/>
                  <h3 className="font-tertiary uppercase tracking-[2px] text-xs font-bold text-gray-700">{col.label}</h3>
                </div>
                <span className="text-xs font-bold text-gray-500 bg-white/60 px-2 py-0.5 rounded-full">{colOrds.length}</span>
              </div>
              <div className="p-3 space-y-2.5 min-h-[200px] max-h-[calc(100vh-280px)] overflow-y-auto">
                {colOrds.length === 0 && (
                  <div className="flex items-center justify-center h-20 text-gray-300 text-xs font-tertiary uppercase tracking-[1px]">Empty</div>
                )}
                {colOrds.map(o => {
                  const mins = Math.floor((Date.now() - new Date(o.created_at).getTime()) / 60000);
                  const overdue = mins > 30;
                  return (
                    <div key={o.id} onClick={() => advance(o)}
                      className={`rounded-xl p-3 cursor-pointer transition-all hover:shadow-md active:scale-[0.98]
                        ${o.is_priority ? 'bg-red-50 border-2 border-red-300' : overdue ? 'bg-amber-50 border-2 border-amber-200' : 'bg-gray-50 border border-gray-100 hover:border-gray-200'}`}>
                      <div className="flex items-start justify-between mb-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm">{ORDER_TYPE_ICONS[o.order_type] ?? '📋'}</span>
                          <span className="font-bold text-gray-900 text-sm">#{o.id}</span>
                          {o.is_priority && <FaFlag className="text-red-500 text-[10px]"/>}
                        </div>
                        <button onClick={e=>{e.stopPropagation();togglePriority(o)}} className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${o.is_priority?'bg-red-500 text-white':'bg-gray-200 text-gray-400 hover:bg-red-100 hover:text-red-500'}`}>
                          <FaFlag className="text-[8px]"/>
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 mb-1">
                        {o.table_number ? `Table ${o.table_number}` : o.room_number ? `Room ${o.room_number}` : o.zone_identifier ? `Zone ${o.zone_identifier}` : o.customer_name || 'Takeaway'}
                      </p>
                      <p className="text-xs text-gray-400">{o.items.reduce((s,i)=>s+i.quantity,0)} items</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="font-bold text-accent text-sm">${o.total}</span>
                        <span className={`text-[10px] font-tertiary ${overdue?'text-amber-600 font-bold':mins>15?'text-orange-500':'text-gray-400'}`}>{elapsed(o.created_at)}</span>
                      </div>
                      {TRANSITIONS[o.status] && (
                        <div className="mt-2 text-center text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">
                          Tap → {TRANSITIONS[o.status] === 'pending' ? 'Preparing' : TRANSITIONS[o.status]}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
