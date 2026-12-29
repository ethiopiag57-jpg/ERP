/**
 * Restaurant Reports — daily, weekly, monthly sales + top items.
 */
import { useState, useEffect } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import * as api from '../../api';
import type { ApiRestaurantReport } from '../../api';
import { FaSync, FaDownload, FaChartBar } from 'react-icons/fa';

function downloadCSV(filename: string, rows: string[][]) {
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a'); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function RestaurantReports() {
  const { orders, tables } = useRestaurant();
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [report, setReport] = useState<ApiRestaurantReport | null>(null);
  const [loading, setLoading] = useState(false);

  const loadReport = async () => {
    setLoading(true);
    try {
      const data = await api.fetchRestaurantReports(period);
      setReport(data);
    } catch {
      // silently fall back — show orders-based summary
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadReport(); }, [period]); // eslint-disable-line react-hooks/exhaustive-deps

  // Client-side summary from orders context (fallback / supplement)
  const paidOrders   = orders.filter(o => o.status === 'paid');
  const totalRevenue = paidOrders.reduce((s, o) => s + parseFloat(o.total), 0);
  const totalOrders  = orders.length;
  const today        = new Date().toISOString().split('T')[0];
  const todayRevenue = paidOrders.filter(o => o.created_at.startsWith(today))
    .reduce((s, o) => s + parseFloat(o.total), 0);

  const exportSales = () => {
    if (!report) return;
    const periodKey = period === 'daily' ? 'date' : period === 'weekly' ? 'week' : 'month';
    const rows = [
      ['Period', 'Orders', 'Revenue'],
      ...report.data.map(d => [d[periodKey as keyof typeof d] ?? '', d.orders, d.revenue]),
    ];
    downloadCSV(`restaurant_sales_${period}.csv`, rows.map(r => r.map(String)));
  };

  const exportTopItems = () => {
    if (!report) return;
    const rows = [
      ['Item', 'Qty Sold', 'Revenue'],
      ...report.top_items.map(i => [i.item_name, i.qty, i.revenue]),
    ];
    downloadCSV('restaurant_top_items.csv', rows.map(r => r.map(String)));
  };

  // Bar chart: simple CSS bars
  const maxRevenue = Math.max(...(report?.data.map(d => d.revenue) ?? [1]));

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h2 className="font-primary text-3xl">Reports</h2>
        <button onClick={loadReport} disabled={loading}
          className="flex items-center gap-2 text-xs font-tertiary uppercase tracking-[2px] text-gray-400 hover:text-accent transition-colors">
          <FaSync className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>
      <p className="text-gray-400 text-sm mb-6">Analyse restaurant performance and export data.</p>

      {/* Summary KPIs */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Orders',   value: totalOrders },
          { label: 'Total Revenue',  value: `$${totalRevenue.toLocaleString()}` },
          { label: "Today's Revenue", value: `$${todayRevenue.toLocaleString()}` },
          { label: 'Total Tables',   value: tables.length },
        ].map(({ label, value }) => (
          <div key={label} className="bg-white p-5 shadow-sm">
            <p className="font-primary text-3xl text-accent mb-1">{value}</p>
            <p className="font-tertiary uppercase tracking-[2px] text-[10px] text-gray-400">{label}</p>
          </div>
        ))}
      </div>

      {/* Period tabs */}
      <div className="flex border-b border-gray-100 mb-6">
        {(['daily', 'weekly', 'monthly'] as const).map(p => (
          <button key={p} onClick={() => setPeriod(p)}
            className={`px-6 py-3 font-tertiary uppercase tracking-[2px] text-xs border-b-2 transition-colors capitalize
              ${period === p
                ? 'border-accent text-accent'
                : 'border-transparent text-gray-400 hover:text-gray-600'}`}>
            {p}
          </button>
        ))}
      </div>

      {/* Chart */}
      {report && (
        <div className="bg-white shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <FaChartBar className="text-accent" />
              <h3 className="font-primary text-xl capitalize">{period} Sales</h3>
            </div>
            <button onClick={exportSales}
              className="flex items-center gap-2 border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2 hover:border-accent hover:text-accent transition-colors">
              <FaDownload /> Export CSV
            </button>
          </div>

          {/* Simple CSS bar chart */}
          <div className="flex items-end gap-1 h-40 overflow-x-auto pb-2">
            {report.data.map((d, i) => {
              const height = maxRevenue > 0 ? Math.max(4, (d.revenue / maxRevenue) * 100) : 4;
              const periodKey = period === 'daily' ? 'date' : period === 'weekly' ? 'week' : 'month';
              const label = String(d[periodKey as keyof typeof d] ?? '').slice(-5);
              return (
                <div key={i} className="flex flex-col items-center gap-1 flex-1 min-w-[32px]">
                  <span className="text-[9px] text-accent font-tertiary">
                    {d.revenue > 0 ? `$${Math.round(d.revenue)}` : ''}
                  </span>
                  <div
                    className="w-full bg-accent/80 hover:bg-accent transition-colors rounded-sm"
                    style={{ height: `${height}%` }}
                    title={`$${d.revenue} — ${d.orders} orders`}
                  />
                  <span className="text-[8px] text-gray-400 font-tertiary truncate w-full text-center">
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Status breakdown */}
      {report && (
        <div className="grid sm:grid-cols-2 gap-6 mb-6">
          <div className="bg-white shadow-sm p-5">
            <h3 className="font-primary text-lg mb-4">Order Status Breakdown</h3>
            <div className="space-y-2">
              {Object.entries(report.status_breakdown).map(([s, count]) => (
                <div key={s} className="flex items-center justify-between">
                  <span className="text-sm capitalize text-gray-600">{s}</span>
                  <span className="text-sm font-medium text-accent">{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top items */}
          <div className="bg-white shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-primary text-lg">Top Selling Items</h3>
              <button onClick={exportTopItems}
                className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400 hover:text-accent transition-colors flex items-center gap-1">
                <FaDownload /> CSV
              </button>
            </div>
            <div className="space-y-2">
              {report.top_items.map((item, i) => (
                <div key={item.item_name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 bg-accent/10 text-accent text-[10px] font-bold flex items-center justify-center rounded-full shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-sm text-gray-700">{item.item_name}</span>
                  </div>
                  <div className="text-right text-xs text-gray-400">
                    <span className="font-medium text-gray-700">{item.qty} sold</span>
                    <span className="ml-2 text-accent">${item.revenue}</span>
                  </div>
                </div>
              ))}
              {report.top_items.length === 0 && (
                <p className="text-gray-300 text-sm">No data yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {!report && !loading && (
        <div className="bg-white shadow-sm p-10 text-center text-gray-300 text-sm">
          No report data available. Start taking orders to see analytics.
        </div>
      )}
    </div>
  );
}
