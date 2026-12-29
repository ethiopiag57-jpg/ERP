/**
 * Order Management — Kanban board + list view with order detail slide-over.
 */
import { useState, useEffect } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import type { ApiOrder, RestaurantOrderStatus } from '../../api';
import {
  FaSync, FaSearch, FaPrint, FaCheckCircle, FaTimesCircle,
  FaList, FaColumns, FaClock, FaArrowRight,
} from 'react-icons/fa';

const STATUS_META: Record<string, { bg: string; text: string; border: string; dot: string; label: string }> = {
  new:       { bg: 'bg-blue-50',   text: 'text-blue-700',   border: 'border-blue-200',   dot: 'bg-blue-500',   label: 'New'       },
  pending:   { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', dot: 'bg-yellow-500', label: 'Pending'   },
  preparing: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', dot: 'bg-orange-500', label: 'Preparing' },
  ready:     { bg: 'bg-emerald-50',text: 'text-emerald-700',border: 'border-emerald-200',dot: 'bg-emerald-500',label: 'Ready'     },
  served:    { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', dot: 'bg-purple-500', label: 'Served'    },
  paid:      { bg: 'bg-gray-100',  text: 'text-gray-600',   border: 'border-gray-200',   dot: 'bg-gray-400',   label: 'Paid'      },
  cancelled: { bg: 'bg-red-50',    text: 'text-red-600',    border: 'border-red-200',    dot: 'bg-red-500',    label: 'Cancelled' },
};

const NEXT: Record<string, RestaurantOrderStatus[]> = {
  new:       ['pending','cancelled'],
  pending:   ['preparing','cancelled'],
  preparing: ['ready','cancelled'],
  ready:     ['served'],
  served:    ['paid'],
  paid:      [],
  cancelled: [],
};

const ACTIVE_COLS: RestaurantOrderStatus[] = ['new','pending','preparing','ready'];

// ── Order Card (Kanban) ───────────────────────────────────────────────────────
function OrderCard({ order, onClick }: { order: ApiOrder; onClick: () => void }) {
  const elapsed = Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000);
  const urgent  = elapsed > 20 && order.status !== 'paid' && order.status !== 'cancelled';
  return (
    <div onClick={onClick}
      className={`bg-white rounded-2xl border-2 p-4 cursor-pointer hover:shadow-md transition-all group
        ${urgent ? 'border-red-200 hover:border-red-300' : 'border-gray-100 hover:border-accent/30'}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="font-primary text-lg text-gray-800">
          {order.table_number ? `Table ${order.table_number}` : 'Takeaway'}
        </span>
        <span className="font-bold text-accent text-sm">${order.total}</span>
      </div>
      <p className="text-[10px] font-tertiary uppercase tracking-[1px] text-gray-400 mb-3">
        Order #{order.id} · {order.items.reduce((s,i)=>s+i.quantity,0)} items
      </p>
      <div className="space-y-1 mb-3">
        {order.items.slice(0,2).map(i => (
          <p key={i.id} className="text-xs text-gray-600 truncate">{i.quantity}× {i.item_name}</p>
        ))}
        {order.items.length > 2 && (
          <p className="text-xs text-gray-400">+{order.items.length - 2} more…</p>
        )}
      </div>
      <div className="flex items-center justify-between">
        <span className={`flex items-center gap-1 text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${urgent ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-500'}`}>
          <FaClock className="text-[8px]" /> {elapsed}m ago
        </span>
        <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-accent opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
          Manage <FaArrowRight className="text-[8px]" />
        </span>
      </div>
    </div>
  );
}

// ── Order Detail Slide-over ───────────────────────────────────────────────────
function OrderSlideOver({ order, onClose, onUpdateStatus }: {
  order: ApiOrder; onClose: () => void;
  onUpdateStatus: (id: number, s: RestaurantOrderStatus, pm?: string) => void;
}) {
  const [payMethod, setPayMethod] = useState(order.payment_method || 'cash');
  const meta = STATUS_META[order.status];
  const nextOptions = NEXT[order.status] ?? [];

  const printReceipt = () => {
    const win = window.open('', '_blank', 'width=380,height=620');
    if (!win) return;
    win.document.write(`<html><head><title>Receipt #${order.id}</title>
    <style>body{font-family:monospace;padding:24px;font-size:13px;max-width:320px;margin:auto}
    hr{border:1px dashed #ccc}.row{display:flex;justify-content:space-between;margin:4px 0}
    .total{font-size:16px;font-weight:bold;border-top:2px solid #000;padding-top:8px;margin-top:8px}</style>
    </head><body>
    <h2 style="text-align:center;margin:0 0 4px">Bloom Addis</h2>
    <p style="text-align:center;color:#888;font-size:11px">Restaurant Receipt</p><hr/>
    <div class="row"><b>Order #${order.id}</b><span>${new Date(order.created_at).toLocaleTimeString()}</span></div>
    <div class="row"><span>Table</span><span>${order.table_number ? `Table ${order.table_number}` : 'Takeaway'}</span></div>
    <hr/>
    ${order.items.map(i=>`<div class="row"><span>${i.quantity}× ${i.item_name}</span><span>$${i.subtotal}</span></div>`).join('')}
    <hr/>
    <div class="row"><span>Subtotal</span><span>$${order.subtotal}</span></div>
    <div class="row"><span>Tax (15%)</span><span>$${order.tax}</span></div>
    <div class="row total"><span>TOTAL</span><span>$${order.total}</span></div>
    <hr/><p style="text-align:center;margin-top:12px">Thank you! 🙏</p>
    </body></html>`);
    win.document.close(); win.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative ml-auto w-full max-w-md h-full bg-white shadow-2xl flex flex-col">
        {/* Header */}
        <div className="shrink-0 px-6 py-5 border-b border-gray-100">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-tertiary uppercase tracking-[3px] text-[10px] text-gray-400 mb-1">Order #{order.id}</p>
              <h3 className="font-primary text-2xl text-gray-900">
                {order.table_number ? `Table ${order.table_number}` : 'Takeaway'}
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">{new Date(order.created_at).toLocaleString()}</p>
            </div>
            <span className={`text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 rounded-full flex items-center gap-1.5 ${meta.bg} ${meta.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />{meta.label}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Items */}
          <div>
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-3">Items Ordered</p>
            <div className="space-y-2">
              {order.items.map(item => (
                <div key={item.id} className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3">
                  <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                    <span className="font-bold text-accent text-xs">{item.quantity}×</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{item.item_name}</p>
                    {item.notes && <p className="text-xs text-gray-400 italic">{item.notes}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-gray-400">${item.unit_price} each</p>
                    <p className="text-sm font-semibold text-accent">${item.subtotal}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="bg-gray-50 rounded-2xl p-4 space-y-2">
            <div className="flex justify-between text-sm text-gray-600"><span>Subtotal</span><span>${order.subtotal}</span></div>
            <div className="flex justify-between text-sm text-gray-400"><span>Tax (15%)</span><span>${order.tax}</span></div>
            <div className="flex justify-between text-base font-bold text-gray-900 border-t border-gray-200 pt-2 mt-1">
              <span>Total</span><span className="text-accent">${order.total}</span>
            </div>
          </div>

          {/* Payment method selector (when serving) */}
          {order.status === 'served' && (
            <div>
              <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Payment Method</p>
              <div className="flex gap-2">
                {['cash','card','mobile'].map(m => (
                  <button key={m} type="button" onClick={() => setPayMethod(m)}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-tertiary uppercase tracking-[1px] border-2 transition-all
                      ${payMethod === m ? 'bg-accent border-accent text-white' : 'border-gray-200 text-gray-500 hover:border-accent/40'}`}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Next status actions */}
          {nextOptions.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Actions</p>
              {nextOptions.map(s => (
                <button key={s} onClick={() => { onUpdateStatus(order.id, s, s==='paid'?payMethod:undefined); onClose(); }}
                  className={`w-full flex items-center justify-center gap-2 font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl transition-all
                    ${s === 'cancelled'
                      ? 'border-2 border-red-200 text-red-500 hover:bg-red-50'
                      : 'bg-accent text-white hover:bg-accent-hover'}`}>
                  {s === 'cancelled' ? <FaTimesCircle /> : <FaCheckCircle />}
                  {s === 'paid' ? 'Mark as Paid' : `Move to ${s.charAt(0).toUpperCase()+s.slice(1)}`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-6 py-4 border-t border-gray-100 flex gap-3">
          <button onClick={printReceipt}
            className="flex-1 flex items-center justify-center gap-2 border-2 border-gray-200 text-gray-500 font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:border-gray-400 transition-colors">
            <FaPrint /> Print Receipt
          </button>
          <button onClick={onClose}
            className="flex-1 flex items-center justify-center gap-2 bg-gray-100 text-gray-600 font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:bg-gray-200 transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function OrderManagement() {
  const { orders, loading, loadOrders, updateOrderStatus } = useRestaurant();
  const [selected,     setSelected]     = useState<ApiOrder|null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [search,       setSearch]       = useState('');
  const [viewMode,     setViewMode]     = useState<'kanban'|'list'>('kanban');

  useEffect(() => { loadOrders(); }, []); // eslint-disable-line

  const filtered = orders.filter(o => {
    if (statusFilter && o.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!String(o.id).includes(q) && !String(o.table_number).includes(q) && !o.customer_name.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const allStatuses: RestaurantOrderStatus[] = ['new','pending','preparing','ready','served','paid','cancelled'];

  return (
    <div className="flex flex-col -m-6 lg:-m-8">

      {/* ── Dark Header ── */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">Restaurant Portal</p>
            <h1 className="font-primary text-3xl text-gray-900">Order Management</h1>
          </div>
          <div className="flex items-center gap-3">
            {/* View toggle */}
            <div className="flex gap-0.5 bg-gray-100 p-1 rounded-xl">
              <button onClick={() => setViewMode('kanban')}
                className={`p-2 rounded-lg transition-all ${viewMode==='kanban' ? 'bg-white text-accent shadow' : 'text-gray-500 hover:text-white'}`}>
                <FaColumns />
              </button>
              <button onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-all ${viewMode==='list' ? 'bg-white text-accent shadow' : 'text-gray-500 hover:text-white'}`}>
                <FaList />
              </button>
            </div>
            <button onClick={() => loadOrders()} disabled={loading}
              className="flex items-center gap-2 text-gray-400 hover:text-white text-xs font-tertiary uppercase tracking-[2px] transition-colors">
              <FaSync className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </div>

        {/* Status counters */}
        <div className="flex flex-wrap gap-2 mt-4">
          {['', ...allStatuses].map(s => {
            const cnt = s ? orders.filter(o => o.status === s).length : orders.length;
            const meta = s ? STATUS_META[s] : null;
            return (
              <button key={s} onClick={() => setStatusFilter(s)}
                className={`flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 rounded-full border transition-all
                  ${statusFilter === s ? 'bg-accent border-accent text-white' : 'border-gray-200 text-gray-500 hover:border-white/50 hover:text-white'}`}>
                {meta && <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />}
                {s || 'All'} ({cnt})
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex-1 p-5 lg:p-6 bg-gray-50 overflow-auto">

        {/* Search */}
        <div className="relative max-w-xs mb-5">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search order, table…"
            className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-accent bg-white" />
        </div>

        {/* Kanban view */}
        {viewMode === 'kanban' && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {ACTIVE_COLS.map(col => {
              const meta = STATUS_META[col];
              const colOrders = filtered.filter(o => o.status === col);
              return (
                <div key={col} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                  {/* Column header */}
                  <div className={`px-4 py-3 border-b border-gray-100 flex items-center justify-between`}>
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                      <span className="text-xs font-tertiary uppercase tracking-[2px] text-gray-700">{meta.label}</span>
                    </div>
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${meta.bg} ${meta.text}`}>
                      {colOrders.length}
                    </span>
                  </div>
                  {/* Cards */}
                  <div className="p-3 space-y-3 min-h-[200px]">
                    {colOrders.length === 0
                      ? <p className="text-center text-gray-300 text-xs py-8">No orders</p>
                      : colOrders.map(o => <OrderCard key={o.id} order={o} onClick={() => setSelected(o)} />)}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* List view */}
        {viewMode === 'list' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left">
                    {['#','Table','Items','Total','Time','Status',''].map(h => (
                      <th key={h} className="px-4 py-3 font-tertiary uppercase tracking-[2px] text-xs text-gray-400 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0
                    ? <tr><td colSpan={7} className="text-center py-12 text-gray-300">No orders found.</td></tr>
                    : filtered.map(o => {
                        const meta = STATUS_META[o.status];
                        const elapsed = Math.floor((Date.now()-new Date(o.created_at).getTime())/60000);
                        return (
                          <tr key={o.id} className="border-t border-gray-50 hover:bg-gray-50/50 cursor-pointer" onClick={() => setSelected(o)}>
                            <td className="px-4 py-3 font-tertiary text-xs text-gray-400">#{o.id}</td>
                            <td className="px-4 py-3 font-semibold">{o.table_number ? `Table ${o.table_number}` : 'Takeaway'}</td>
                            <td className="px-4 py-3 text-gray-500">{o.items.reduce((s,i)=>s+i.quantity,0)} items</td>
                            <td className="px-4 py-3 font-bold text-accent">${o.total}</td>
                            <td className="px-4 py-3 text-gray-400 text-xs">{elapsed}m ago</td>
                            <td className="px-4 py-3">
                              <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full flex items-center gap-1 w-fit ${meta.bg} ${meta.text}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />{meta.label}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-accent hover:underline flex items-center gap-1">
                                Manage <FaArrowRight className="text-[8px]" />
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {selected && (
        <OrderSlideOver order={selected} onClose={() => setSelected(null)}
          onUpdateStatus={(id, s, pm) => { updateOrderStatus(id, s, pm); setSelected(null); }} />
      )}
    </div>
  );
}
