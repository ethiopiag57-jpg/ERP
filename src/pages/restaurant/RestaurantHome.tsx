/**
 * Restaurant Home — Dashboard
 * KPIs: Today's Revenue · Orders · Average Check · Covers
 *       Open Tables · Pending Orders · Sales by Outlet
 */
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useRestaurant } from '../../context/RestaurantContext';
import {
  FaShoppingCart, FaDollarSign, FaChair, FaFire,
  FaSync, FaArrowRight, FaUtensils, FaClipboardList,
  FaChartBar, FaQrcode, FaUsers, FaReceipt, FaClock,
} from 'react-icons/fa';

// ── Status badge meta ─────────────────────────────────────────────────────────
const STATUS_META: Record<string, { bg: string; dot: string; label: string }> = {
  new:       { bg: 'bg-blue-50  text-blue-700',    dot: 'bg-blue-500',    label: 'New'       },
  pending:   { bg: 'bg-yellow-50 text-yellow-700', dot: 'bg-yellow-500',  label: 'Pending'   },
  preparing: { bg: 'bg-orange-50 text-orange-700', dot: 'bg-orange-500',  label: 'Preparing' },
  ready:     { bg: 'bg-emerald-50 text-emerald-700',dot: 'bg-emerald-500',label: 'Ready'     },
  served:    { bg: 'bg-purple-50 text-purple-700', dot: 'bg-purple-500',  label: 'Served'    },
  paid:      { bg: 'bg-gray-100  text-gray-600',   dot: 'bg-gray-400',    label: 'Paid'      },
  cancelled: { bg: 'bg-red-50   text-red-600',     dot: 'bg-red-500',     label: 'Cancelled' },
};

// ── Outlet colour palette (cycles for extra categories) ──────────────────────
const OUTLET_COLOURS = [
  { bar: 'bg-accent',       text: 'text-accent'       },
  { bar: 'bg-emerald-500',  text: 'text-emerald-600'  },
  { bar: 'bg-blue-500',     text: 'text-blue-600'     },
  { bar: 'bg-purple-500',   text: 'text-purple-600'   },
  { bar: 'bg-rose-500',     text: 'text-rose-600'     },
  { bar: 'bg-amber-500',    text: 'text-amber-600'    },
];

export default function RestaurantHome() {
  const { dashboard, orders, loading, loadDashboard, loadOrders } = useRestaurant();

  useEffect(() => { loadDashboard(); loadOrders(); }, []); // eslint-disable-line

  const active  = orders.filter(o => ['new', 'pending', 'preparing', 'ready'].includes(o.status));
  const today   = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  // derive live pending count from local orders when dashboard hasn't loaded yet
  const pendingCount  = dashboard?.pending_orders  ?? orders.filter(o => ['new','pending'].includes(o.status)).length;
  const activeCount   = dashboard?.active_orders   ?? active.length;
  const openTables    = dashboard?.available_tables ?? 0;
  const avgCheck      = dashboard?.average_check   ?? 0;
  const covers        = dashboard?.covers          ?? 0;
  const revenueToday  = dashboard?.revenue_today   ?? 0;
  const ordersToday   = dashboard?.total_orders_today ?? 0;

  // Sales by outlet — max revenue for bar scaling
  const outlets     = dashboard?.sales_by_outlet ?? [];
  const maxRevenue  = outlets.reduce((m, o) => Math.max(m, o.revenue), 1);

  // ── 7 KPI cards definition ──────────────────────────────────────────────────
  const kpis = [
    {
      icon:  FaDollarSign,
      label: "Today's Revenue",
      value: `$${Number(revenueToday).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      color: 'text-accent',
      glow:  'bg-accent/15',
      sub:   'Paid orders',
    },
    {
      icon:  FaShoppingCart,
      label: "Today's Orders",
      value: String(ordersToday),
      color: 'text-blue-500',
      glow:  'bg-blue-500/15',
      sub:   'All statuses',
    },
    {
      icon:  FaReceipt,
      label: 'Average Check',
      value: avgCheck ? `$${Number(avgCheck).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—',
      color: 'text-violet-500',
      glow:  'bg-violet-500/15',
      sub:   'Per paid order',
    },
    {
      icon:  FaUsers,
      label: 'Covers',
      value: String(covers),
      color: 'text-teal-500',
      glow:  'bg-teal-500/15',
      sub:   'Guests served today',
    },
    {
      icon:  FaChair,
      label: 'Open Tables',
      value: String(openTables),
      color: 'text-emerald-500',
      glow:  'bg-emerald-500/15',
      sub:   'Available now',
    },
    {
      icon:  FaClock,
      label: 'Pending Orders',
      value: String(pendingCount),
      color: 'text-orange-500',
      glow:  'bg-orange-500/15',
      sub:   'Awaiting kitchen',
    },
    {
      icon:  FaFire,
      label: 'Active Orders',
      value: String(activeCount),
      color: 'text-rose-500',
      glow:  'bg-rose-500/15',
      sub:   'In progress',
    },
  ];

  return (
    <div className="flex flex-col -m-6 lg:-m-8">

      {/* ── Header ── */}
      <div className="shrink-0 px-6 lg:px-8 py-6 bg-white border-b border-gray-100">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-1">Bloom Addis Hotel</p>
            <h1 className="font-primary text-3xl text-gray-900 leading-tight">Restaurant Dashboard</h1>
            <p className="text-gray-400 text-sm mt-1 font-tertiary">{today}</p>
          </div>
          <button
            onClick={() => { loadDashboard(); loadOrders(); }}
            disabled={loading}
            className="flex items-center gap-2 text-gray-400 hover:text-gray-700 text-xs font-tertiary uppercase tracking-[2px] transition-colors mt-1">
            <FaSync className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        {/* ── 7 KPI cards — responsive: 2 col → 4 col → 7 col ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
          {kpis.map(({ icon: Icon, label, value, color, glow, sub }) => (
            <div key={label} className="bg-gray-50 border border-gray-200 rounded-2xl p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className={`w-9 h-9 ${glow} rounded-xl flex items-center justify-center shrink-0`}>
                  <Icon className={`${color} text-sm`} />
                </div>
              </div>
              <p className={`font-primary text-2xl leading-none ${color}`}>{value}</p>
              <div>
                <p className="text-gray-700 text-[11px] font-semibold leading-tight">{label}</p>
                <p className="text-gray-400 text-[10px] font-tertiary mt-0.5">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex-1 p-6 lg:p-8 bg-gray-50 space-y-8">

        {/* ── Sales by Outlet ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <FaChartBar className="text-accent text-base" />
              <h2 className="font-primary text-xl text-gray-800">Sales by Outlet</h2>
            </div>
            <span className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Today</span>
          </div>

          {outlets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-gray-300">
              <FaChartBar className="text-4xl" />
              <p className="text-sm">No paid orders yet today</p>
            </div>
          ) : (
            <div className="space-y-4">
              {outlets.map((outlet, i) => {
                const colour = OUTLET_COLOURS[i % OUTLET_COLOURS.length];
                const pct    = Math.round((outlet.revenue / maxRevenue) * 100);
                return (
                  <div key={outlet.outlet}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${colour.bar}`} />
                        <span className="text-sm font-medium text-gray-700">{outlet.outlet}</span>
                        <span className="text-[10px] text-gray-400 font-tertiary">
                          {outlet.orders} order{outlet.orders !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <span className={`text-sm font-bold ${colour.text}`}>
                        ${outlet.revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${colour.bar} rounded-full transition-all duration-700`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Quick Actions ── */}
        <div>
          <h2 className="font-primary text-xl text-gray-800 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Menu Items', to: '/restaurant/menu',    icon: FaUtensils,      light: 'bg-accent/10 text-accent'      },
              { label: 'Tables',     to: '/restaurant/tables',  icon: FaChair,         light: 'bg-emerald-50 text-emerald-600' },
              { label: 'Orders',     to: '/restaurant/orders',  icon: FaClipboardList, light: 'bg-orange-50 text-orange-600'  },
              { label: 'QR Codes',   to: '/restaurant/qrcodes', icon: FaQrcode,        light: 'bg-purple-50 text-purple-600'  },
            ].map(({ label, to, icon: Icon, light }) => (
              <Link key={to} to={to}
                className="group flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm hover:shadow-md border border-transparent hover:border-gray-100 transition-all">
                <div className={`w-11 h-11 ${light} rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform`}>
                  <Icon className="text-base" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{label}</p>
                  <p className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1px]">Manage</p>
                </div>
                <FaArrowRight className="text-gray-300 text-xs group-hover:text-accent transition-colors shrink-0" />
              </Link>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">

          {/* ── Live Orders ── */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                <h3 className="font-primary text-lg text-gray-800">Live Orders</h3>
                <span className="text-xs font-tertiary uppercase tracking-[1px] bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full">
                  {active.length} active
                </span>
              </div>
              <Link to="/restaurant/orders"
                className="flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[2px] text-accent hover:underline">
                View All <FaArrowRight className="text-[8px]" />
              </Link>
            </div>

            {active.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <span className="text-4xl">🍽️</span>
                <p className="text-gray-400 text-sm">No active orders right now</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {active.slice(0, 6).map(order => {
                  const meta    = STATUS_META[order.status];
                  const elapsed = Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000);
                  return (
                    <div key={order.id} className="flex items-center gap-4 px-6 py-3.5 hover:bg-gray-50/60 transition-colors">
                      <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
                        <span className="font-primary text-sm text-gray-700">#{order.id}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-gray-800">
                            {order.table_number ? `Table ${order.table_number}` : 'Takeaway'}
                          </p>
                          <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full flex items-center gap-1 ${meta?.bg}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${meta?.dot}`} />{meta?.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400">
                          {order.items.reduce((s, i) => s + i.quantity, 0)} items · {elapsed}m ago
                        </p>
                      </div>
                      <span className="font-bold text-accent shrink-0">${order.total}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Popular + Reports ── */}
          <div className="flex flex-col gap-4">
            {dashboard?.top_items && dashboard.top_items.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex-1">
                <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-50">
                  <FaFire className="text-orange-500 text-sm" />
                  <h3 className="font-primary text-lg text-gray-800">Popular</h3>
                </div>
                <div className="divide-y divide-gray-50">
                  {dashboard.top_items.slice(0, 5).map((item, i) => (
                    <div key={item.item_name} className="flex items-center gap-3 px-5 py-3">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0
                        ${i === 0 ? 'bg-accent text-white' : i === 1 ? 'bg-gray-200 text-gray-700' : 'bg-gray-100 text-gray-500'}`}>
                        {i + 1}
                      </span>
                      <p className="flex-1 text-sm text-gray-700 truncate">{item.item_name}</p>
                      <span className="text-xs font-tertiary text-gray-400 shrink-0">{item.total_qty}×</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Link to="/restaurant/reports"
              className="group flex items-center gap-4 bg-gradient-to-br from-accent to-amber-700 rounded-2xl p-5 text-white shadow-md hover:shadow-lg transition-shadow">
              <FaChartBar className="text-2xl opacity-80" />
              <div>
                <p className="font-primary text-base">Reports</p>
                <p className="text-amber-200 text-xs font-tertiary uppercase tracking-[1px]">View analytics →</p>
              </div>
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}
