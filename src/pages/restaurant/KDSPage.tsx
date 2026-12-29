/**
 * Kitchen Display System — real-time order items grouped by station.
 * Auto-polls every 10 seconds.
 */
import { useState, useEffect, useCallback } from 'react';
import { FaSync, FaCheck, FaFlag } from 'react-icons/fa';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1');
function authHdr() {
  const t = localStorage.getItem('abh_access_token');
  return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
}

interface KDSItem {
  id: number;
  menu_item: number;
  item_name: string;
  quantity: number;
  notes: string;
  modifiers_snapshot: string;
  station_name: string;
  station_status: string;
  kitchen_station: number | null;
  order: { id:number; order_type:string; table_number:number|null; room_number:string; zone_identifier:string; is_priority:boolean; created_at:string; };
  station_start_at: string | null;
}

interface Station { id:number; name:string; colour:string; }

function elapsed(dt: string) {
  const mins = Math.floor((Date.now() - new Date(dt).getTime()) / 60000);
  return `${mins}m`;
}

const ORDER_TYPE_ICONS: Record<string,string> = { dine_in:'🪑', takeaway:'🥡', room_service:'🛎️', pool_service:'🏊', banquet:'🎉' };

export default function KDSPage() {
  const [items,    setItems]    = useState<KDSItem[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [selStation, setSelStation] = useState<number|null>(null);
  const [loading,  setLoading]  = useState(true);
  const [marking,  setMarking]  = useState<number|null>(null);

  const loadStations = async () => {
    const r = await fetch(`${BASE}/restaurant/kitchen-stations/`, { headers: authHdr() });
    const d = await r.json();
    setStations(Array.isArray(d) ? d : (d.results ?? []));
  };

  const loadItems = useCallback(async () => {
    try {
      const q = selStation ? `?station=${selStation}` : '';
      const r = await fetch(`${BASE}/restaurant/kds/${q}`, { headers: authHdr() });
      const d = await r.json();
      setItems(Array.isArray(d) ? d : (d.results ?? []));
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [selStation]);

  useEffect(() => { loadStations(); }, []);
  useEffect(() => { loadItems(); const id = setInterval(loadItems, 10000); return () => clearInterval(id); }, [loadItems]);

  const markReady = async (itemId: number) => {
    setMarking(itemId);
    await fetch(`${BASE}/restaurant/kds/${itemId}/ready/`, { method:'PATCH', headers: authHdr() });
    await loadItems();
    setMarking(null);
  };

  // Group by station
  const grouped = items.reduce<Record<string, KDSItem[]>>((acc, item) => {
    const key = item.station_name || 'General';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-primary text-3xl text-gray-900">Kitchen Display</h1>
          <p className="text-gray-400 text-sm mt-1">Real-time order items — auto-updates every 10s</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setSelStation(null)}
              className={`px-3 py-1.5 rounded-xl text-xs font-tertiary uppercase tracking-[1px] border-2 transition-all ${selStation===null?'bg-gray-800 border-gray-800 text-white':'border-gray-200 text-gray-500'}`}>
              All
            </button>
            {stations.map(s => (
              <button key={s.id} onClick={() => setSelStation(s.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-tertiary uppercase tracking-[1px] border-2 transition-all ${selStation===s.id?'text-white border-transparent':'border-gray-200 text-gray-500'}`}
                style={selStation===s.id ? {background:s.colour,borderColor:s.colour} : {}}>
                {s.name}
              </button>
            ))}
          </div>
          <button onClick={loadItems} className="flex items-center gap-1.5 text-gray-400 hover:text-gray-600 text-xs font-tertiary uppercase tracking-[2px]">
            <FaSync className={loading?'animate-spin':''}/> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{[...Array(3)].map((_,i)=><div key={i} className="h-48 bg-gray-100 rounded-2xl animate-pulse"/>)}</div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-gray-100 gap-4">
          <span className="text-6xl">👨‍🍳</span>
          <p className="text-gray-400 text-sm">No active items in queue</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
          {Object.entries(grouped).map(([stationName, stItems]) => {
            const stationObj = stations.find(s => s.name === stationName);
            return (
              <div key={stationName} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                <div className="px-4 py-3 flex items-center justify-between"
                  style={{ background: stationObj?.colour ? stationObj.colour + '22' : '#f9fafb', borderBottom: `2px solid ${stationObj?.colour ?? '#e5e7eb'}` }}>
                  <h3 className="font-tertiary uppercase tracking-[2px] text-xs font-bold text-gray-800">{stationName}</h3>
                  <span className="text-xs font-bold bg-white/60 px-2 py-0.5 rounded-full text-gray-600">{stItems.length}</span>
                </div>
                <div className="divide-y divide-gray-50">
                  {stItems
                    .sort((a,b) => (b.order?.is_priority ? 1 : 0) - (a.order?.is_priority ? 1 : 0))
                    .map(item => {
                      const mins = item.station_start_at ? Math.floor((Date.now()-new Date(item.station_start_at).getTime())/60000) : Math.floor((Date.now()-new Date(item.order?.created_at ?? Date.now()).getTime())/60000);
                      const overdue = mins > 20;
                      return (
                        <div key={item.id} className={`p-4 ${item.order?.is_priority ? 'bg-red-50' : overdue ? 'bg-amber-50' : ''}`}>
                          <div className="flex items-start justify-between mb-1">
                            <div className="flex items-center gap-2">
                              {item.order?.is_priority && <FaFlag className="text-red-500 text-[10px] shrink-0"/>}
                              <span className="font-bold text-gray-900">{item.quantity}× {item.item_name}</span>
                            </div>
                            <span className={`text-[10px] font-bold ${overdue?'text-amber-600':mins>10?'text-orange-500':'text-gray-400'}`}>{mins}m</span>
                          </div>
                          {item.modifiers_snapshot && (
                            <p className="text-xs text-blue-600 mb-1">+ {item.modifiers_snapshot}</p>
                          )}
                          {item.notes && <p className="text-xs text-amber-600 mb-1">💬 {item.notes}</p>}
                          <div className="flex items-center justify-between mt-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm">{ORDER_TYPE_ICONS[item.order?.order_type ?? 'dine_in']}</span>
                              <span className="text-xs text-gray-500">
                                {item.order?.table_number ? `Table ${item.order.table_number}` : item.order?.room_number ? `Room ${item.order.room_number}` : item.order?.zone_identifier ? `Zone ${item.order.zone_identifier}` : `#${item.order?.id}`}
                              </span>
                            </div>
                            <button onClick={() => markReady(item.id)}
                              disabled={marking === item.id}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-white text-[10px] font-tertiary uppercase tracking-[1px] hover:bg-emerald-600 transition-colors disabled:opacity-50">
                              {marking === item.id ? '…' : <><FaCheck className="text-[8px]"/> Ready</>}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
